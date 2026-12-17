import type { AppDatabase } from '../db/database.js';
import type { UserTier } from '../domain/catalog.js';

export interface LedgerEntry {
  id: number;
  user_id: number;
  delta: number;
  balance_after: number;
  reason: string;
  ref_type: string;
  ref_id: string;
  note: string;
  created_at: string;
}

const TIER_RANK: Record<UserTier, number> = {
  free: 0,
  entry: 1,
  starter: 2,
  pro: 3,
  team: 4,
};

export function higherTier(current: string, incoming: string): UserTier {
  const curr = (current as UserTier) in TIER_RANK ? (current as UserTier) : 'free';
  const next = (incoming as UserTier) in TIER_RANK ? (incoming as UserTier) : 'free';
  return TIER_RANK[next] > TIER_RANK[curr] ? next : curr;
}

/**
 * Adjust user credits inside an existing SQLite transaction.
 * Throws if resulting balance would be negative.
 */
export function adjustCreditsInTx(
  db: AppDatabase,
  params: {
    userId: number;
    delta: number;
    reason: string;
    refType?: string;
    refId?: string;
    note?: string;
  },
): { balanceAfter: number } {
  const row = db
    .prepare('SELECT credits_balance FROM users WHERE id = ?')
    .get(params.userId) as { credits_balance: number } | undefined;

  if (!row) {
    throw new Error('USER_NOT_FOUND');
  }

  const nextBalance = row.credits_balance + params.delta;
  if (nextBalance < 0) {
    throw new Error('INSUFFICIENT_CREDITS');
  }

  db.prepare(
    "UPDATE users SET credits_balance = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(nextBalance, params.userId);

  db.prepare(
    `INSERT INTO credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    params.userId,
    params.delta,
    nextBalance,
    params.reason,
    params.refType || '',
    params.refId || '',
    params.note || '',
  );

  return { balanceAfter: nextBalance };
}

export function listCreditLedger(db: AppDatabase, userId: number, limit = 50): LedgerEntry[] {
  return db
    .prepare(
      `SELECT id, user_id, delta, balance_after, reason, ref_type, ref_id, note, created_at
       FROM credit_ledger
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .all(userId, limit) as unknown as LedgerEntry[];
}
