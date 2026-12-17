import crypto from 'node:crypto';
import { config } from '../config.js';
import { withTransaction, type AppDatabase } from '../db/database.js';
import { adjustCreditsInTx } from './creditService.js';

export interface UserProfile {
  id: number;
  openid: string;
  nickname: string;
  avatar_url: string;
  credits_balance: number;
  tier: string;
  ip_photo_quota: number;
  persona_quota: number;
  voice_clone_slots: number;
  entry_pack_purchased: number;
  created_at: string;
}

interface JwtPayload {
  uid: number;
  openid: string;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8');
}

export function signToken(userId: number, openid: string): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      uid: userId,
      openid,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
    } satisfies JwtPayload),
  );
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${payload}`).digest(),
  );
  return `${header}.${payload}.${sig}`;
}

export function verifyToken(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = base64UrlEncode(
    crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${payload}`).digest(),
  );
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as JwtPayload;
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function resolveWechatOpenId(wxCode: string): Promise<string> {
  if (!config.wx.appId || !config.wx.appSecret) {
    // Dev/test fallback: deterministic openid derived from code
    const hash = crypto.createHash('sha256').update(`dev:${wxCode}`).digest('hex').slice(0, 20);
    return `dev_openid_${hash}`;
  }
  const url =
    `https://api.weixin.qq.com/sns/jscode2session` +
    `?appid=${encodeURIComponent(config.wx.appId)}` +
    `&secret=${encodeURIComponent(config.wx.appSecret)}` +
    `&js_code=${encodeURIComponent(wxCode)}` +
    `&grant_type=authorization_code`;
  const resp = await fetch(url);
  const data = (await resp.json()) as { openid?: string; errcode?: number; errmsg?: string };
  if (!data.openid) {
    throw new Error(`WECHAT_LOGIN_FAILED:${data.errcode || 'unknown'}:${data.errmsg || ''}`);
  }
  return data.openid;
}

export function getUserById(db: AppDatabase, userId: number): UserProfile | null {
  const row = db
    .prepare(
      `SELECT id, openid, nickname, avatar_url, credits_balance, tier,
              ip_photo_quota, persona_quota, voice_clone_slots, entry_pack_purchased, created_at
       FROM users WHERE id = ?`,
    )
    .get(userId) as UserProfile | undefined;
  return row ?? null;
}

function upsertUserByOpenId(
  db: AppDatabase,
  openid: string,
  nickname?: string,
): { token: string; user: UserProfile; isNewUser: boolean } {
  const outcome = withTransaction(db, () => {
    const existing = db
      .prepare('SELECT id FROM users WHERE openid = ?')
      .get(openid) as { id: number } | undefined;

    if (existing) {
      const user = getUserById(db, existing.id)!;
      return { user, isNewUser: false };
    }

    const displayName = (nickname || '').trim() || `创作者${Math.floor(1000 + Math.random() * 9000)}`;
    const insert = db
      .prepare('INSERT INTO users (openid, nickname) VALUES (?, ?)')
      .run(openid, displayName);
    const userId = Number(insert.lastInsertRowid);

    if (config.newUserBonusCredits > 0) {
      adjustCreditsInTx(db, {
        userId,
        delta: config.newUserBonusCredits,
        reason: 'NEW_USER_BONUS',
        refType: 'registration',
        refId: String(userId),
        note: `新用户注册赠送 ${config.newUserBonusCredits} 积分`,
      });
    }

    return { user: getUserById(db, userId)!, isNewUser: true };
  });

  return {
    token: signToken(outcome.user.id, outcome.user.openid),
    user: outcome.user,
    isNewUser: outcome.isNewUser,
  };
}

export async function loginWithWechatCode(
  db: AppDatabase,
  wxCode: string,
  nickname?: string,
): Promise<{ token: string; user: UserProfile; isNewUser: boolean }> {
  const openid = await resolveWechatOpenId(wxCode);
  return upsertUserByOpenId(db, openid, nickname);
}

/**
 * Invite-only Web login using phone/handle/email identifier without requiring WeChat miniapp code.
 */
export function loginWithWebAccount(
  db: AppDatabase,
  account: string,
  nickname?: string,
): { token: string; user: UserProfile; isNewUser: boolean } {
  const normalized = account.trim().toLowerCase();
  if (normalized.length < 2 || normalized.length > 64) {
    throw new Error('INVALID_ACCOUNT');
  }
  const hash = crypto.createHash('sha256').update(`web:${normalized}`).digest('hex').slice(0, 24);
  const openid = `web_acc_${hash}`;
  return upsertUserByOpenId(db, openid, (nickname || '').trim() || account.trim().slice(0, 24));
}
