import crypto from 'node:crypto';
import { config } from '../config.js';
import { withTransaction, type AppDatabase } from '../db/database.js';
import { adjustCreditsInTx, higherTier } from './creditService.js';
import { getUserById, type UserProfile } from './authService.js';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // excludes ambiguous 0/O/1/I
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 10;

function generateReadableCode(prefix = 'AFM'): string {
  const bytes = crypto.randomBytes(8);
  let raw = '';
  for (let i = 0; i < 8; i++) {
    raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export function normalizeRedeemCode(raw: string): string {
  const compact = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (compact.length === 11 && compact.startsWith('AFM')) {
    return `${compact.slice(0, 3)}-${compact.slice(3, 7)}-${compact.slice(7, 11)}`;
  }
  return raw.trim().toUpperCase();
}

export interface SeedBatchSummary {
  batchCode: string;
  title: string;
  maxCodes: number;
  creditsPerCode: number;
  totalGenerated: number;
  redeemedCount: number;
  remainingCount: number;
}

/**
 * Ensure the initial limited 20-code free-trial batch exists and is populated up to maxCodes.
 * Idempotent: running it again returns the existing batch and codes without exceeding 20.
 */
export function ensureSeedBatch20(
  db: AppDatabase,
  options?: {
    batchCode?: string;
    title?: string;
    maxCodes?: number;
    creditsPerCode?: number;
    expiresAt?: string | null;
  },
): { batch: SeedBatchSummary; codes: Array<{ code: string; status: string }> } {
  const batchCode = options?.batchCode || config.seedBatch.batchCode;
  const maxCodes = options?.maxCodes ?? config.seedBatch.maxCodes; // default 20
  const creditsPerCode = options?.creditsPerCode ?? config.seedBatch.creditsPerCode; // default 300
  const title = options?.title || `首批限量 ${maxCodes} 个免费体验兑换码`;
  const expiresAt = options?.expiresAt ?? null;

  return withTransaction(db, () => {
    const existingBatch = db
      .prepare('SELECT * FROM redeem_batches WHERE batch_code = ?')
      .get(batchCode) as { batch_code: string; max_codes: number; credits_per_code: number; title: string } | undefined;

    if (!existingBatch) {
      db.prepare(
        `INSERT INTO redeem_batches
         (batch_code, title, max_codes, credits_per_code, grant_tier, grant_ip_quota, grant_persona_quota, max_per_user, expires_at)
         VALUES (?, ?, ?, ?, 'entry', 10, 2, 1, ?)`,
      ).run(batchCode, title, maxCodes, creditsPerCode, expiresAt);
    }

    const currentRows = db
      .prepare('SELECT code, status FROM redeem_codes WHERE batch_code = ? ORDER BY created_at ASC')
      .all(batchCode) as Array<{ code: string; status: string }>;

    const targetMax = existingBatch ? existingBatch.max_codes : maxCodes;
    const needed = Math.max(0, targetMax - currentRows.length);

    const insertCode = db.prepare('INSERT INTO redeem_codes (code, batch_code) VALUES (?, ?)');
    for (let i = 0; i < needed; i++) {
      let inserted = false;
      for (let tries = 0; tries < 10 && !inserted; tries++) {
        const candidate = generateReadableCode('AFM');
        const exists = db.prepare('SELECT 1 FROM redeem_codes WHERE code = ?').get(candidate);
        if (!exists) {
          insertCode.run(candidate, batchCode);
          inserted = true;
        }
      }
    }

    const finalCodes = db
      .prepare('SELECT code, status FROM redeem_codes WHERE batch_code = ? ORDER BY rowid ASC')
      .all(batchCode) as Array<{ code: string; status: string }>;

    const redeemedCount = finalCodes.filter((c) => c.status === 'redeemed').length;
    const summary: SeedBatchSummary = {
      batchCode,
      title: existingBatch ? existingBatch.title : title,
      maxCodes: targetMax,
      creditsPerCode: existingBatch ? existingBatch.credits_per_code : creditsPerCode,
      totalGenerated: finalCodes.length,
      redeemedCount,
      remainingCount: Math.max(0, finalCodes.length - redeemedCount),
    };

    return { batch: summary, codes: finalCodes };
  });
}

export function getSeedBatchPublicStatus(db: AppDatabase, batchCode = config.seedBatch.batchCode): SeedBatchSummary | null {
  const batch = db
    .prepare('SELECT batch_code, title, max_codes, credits_per_code FROM redeem_batches WHERE batch_code = ?')
    .get(batchCode) as { batch_code: string; title: string; max_codes: number; credits_per_code: number } | undefined;
  if (!batch) return null;

  const stats = db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'redeemed' THEN 1 ELSE 0 END) AS redeemed
       FROM redeem_codes WHERE batch_code = ?`,
    )
    .get(batchCode) as { total: number; redeemed: number | null };

  const redeemedCount = Number(stats.redeemed || 0);
  const totalGenerated = Number(stats.total || 0);
  return {
    batchCode: batch.batch_code,
    title: batch.title,
    maxCodes: batch.max_codes,
    creditsPerCode: batch.credits_per_code,
    totalGenerated,
    redeemedCount,
    remainingCount: Math.max(0, totalGenerated - redeemedCount),
  };
}

function recordFailedAttempt(db: AppDatabase, userId: number): void {
  const row = db
    .prepare('SELECT failed_count FROM redeem_attempts WHERE user_id = ?')
    .get(userId) as { failed_count: number } | undefined;

  const nextCount = (row?.failed_count || 0) + 1;
  const lockedUntil =
    nextCount >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString()
      : null;

  db.prepare(
    `INSERT INTO redeem_attempts (user_id, failed_count, locked_until, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       failed_count = excluded.failed_count,
       locked_until = excluded.locked_until,
       updated_at = datetime('now')`,
  ).run(userId, nextCount, lockedUntil);
}

function clearFailedAttempts(db: AppDatabase, userId: number): void {
  db.prepare('DELETE FROM redeem_attempts WHERE user_id = ?').run(userId);
}

export function redeemCodeForUser(
  db: AppDatabase,
  userId: number,
  rawCode: string,
): {
  code: string;
  batchTitle: string;
  creditsGranted: number;
  user: UserProfile;
} {
  const code = normalizeRedeemCode(rawCode);
  if (!code || code.length < 6) {
    throw new Error('INVALID_CODE_FORMAT');
  }

  return withTransaction(db, () => {
    // 1. Check brute-force cooldown lock
    const attempt = db
      .prepare('SELECT failed_count, locked_until FROM redeem_attempts WHERE user_id = ?')
      .get(userId) as { failed_count: number; locked_until: string | null } | undefined;

    if (attempt?.locked_until && new Date(attempt.locked_until).getTime() > Date.now()) {
      throw new Error('REDEEM_TEMP_LOCKED');
    }

    // 2. Look up code + batch
    const row = db
      .prepare(
        `SELECT c.code, c.status, c.batch_code,
                b.title, b.credits_per_code, b.grant_tier, b.grant_ip_quota,
                b.grant_persona_quota, b.max_per_user, b.expires_at
         FROM redeem_codes c
         JOIN redeem_batches b ON b.batch_code = c.batch_code
         WHERE c.code = ?`,
      )
      .get(code) as
      | {
          code: string;
          status: string;
          batch_code: string;
          title: string;
          credits_per_code: number;
          grant_tier: string;
          grant_ip_quota: number;
          grant_persona_quota: number;
          max_per_user: number;
          expires_at: string | null;
        }
      | undefined;

    if (!row) {
      recordFailedAttempt(db, userId);
      throw new Error('REDEEM_CODE_NOT_FOUND');
    }

    if (row.status !== 'unused') {
      throw new Error('REDEEM_CODE_ALREADY_USED');
    }

    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
      throw new Error('REDEEM_CODE_EXPIRED');
    }

    // 3. Enforce single redemption per user per batch
    const userBatchCount = db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM redeem_codes
         WHERE batch_code = ? AND redeemed_by_user_id = ? AND status = 'redeemed'`,
      )
      .get(row.batch_code, userId) as { cnt: number };

    if (Number(userBatchCount.cnt) >= row.max_per_user) {
      throw new Error('BATCH_USER_LIMIT_REACHED');
    }

    // 4. Mark code redeemed atomically
    const updateRes = db
      .prepare(
        `UPDATE redeem_codes
         SET status = 'redeemed', redeemed_by_user_id = ?, redeemed_at = datetime('now')
         WHERE code = ? AND status = 'unused'`,
      )
      .run(userId, row.code);

    if (updateRes.changes !== 1) {
      throw new Error('REDEEM_CODE_ALREADY_USED');
    }

    // 5. Grant credits and trial entitlements
    const currentUser = getUserById(db, userId);
    if (!currentUser) {
      throw new Error('USER_NOT_FOUND');
    }

    adjustCreditsInTx(db, {
      userId,
      delta: row.credits_per_code,
      reason: 'REDEEM_CODE',
      refType: 'redeem_code',
      refId: row.code,
      note: `${row.title}（${row.code}）`,
    });

    const nextTier = higherTier(currentUser.tier, row.grant_tier);
    const nextIpQuota = Math.max(currentUser.ip_photo_quota, row.grant_ip_quota);
    const nextPersonaQuota = Math.max(currentUser.persona_quota, row.grant_persona_quota);

    db.prepare(
      `UPDATE users
       SET tier = ?, ip_photo_quota = ?, persona_quota = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(nextTier, nextIpQuota, nextPersonaQuota, userId);

    clearFailedAttempts(db, userId);

    return {
      code: row.code,
      batchTitle: row.title,
      creditsGranted: row.credits_per_code,
      user: getUserById(db, userId)!,
    };
  });
}

export function listUserRedemptions(db: AppDatabase, userId: number) {
  return db
    .prepare(
      `SELECT c.code, c.batch_code, c.redeemed_at, b.title, b.credits_per_code
       FROM redeem_codes c
       JOIN redeem_batches b ON b.batch_code = c.batch_code
       WHERE c.redeemed_by_user_id = ? AND c.status = 'redeemed'
       ORDER BY c.redeemed_at DESC`,
    )
    .all(userId);
}
