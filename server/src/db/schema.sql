PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL DEFAULT '创作者',
  avatar_url TEXT NOT NULL DEFAULT '',
  credits_balance INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'free', -- free | entry | starter | pro | team
  ip_photo_quota INTEGER NOT NULL DEFAULT 0,
  persona_quota INTEGER NOT NULL DEFAULT 1,
  voice_clone_slots INTEGER NOT NULL DEFAULT 0,
  entry_pack_purchased INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS credit_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  reason TEXT NOT NULL, -- NEW_USER_BONUS | REDEEM_CODE | PAY_RECHARGE | TASK_FREEZE | TASK_REFUND_DIFF | TASK_FAIL_REFUND
  ref_type TEXT NOT NULL DEFAULT '',
  ref_id TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_user ON credit_ledger(user_id, id DESC);

CREATE TABLE IF NOT EXISTS redeem_batches (
  batch_code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  max_codes INTEGER NOT NULL,
  credits_per_code INTEGER NOT NULL,
  grant_tier TEXT NOT NULL DEFAULT 'entry',
  grant_ip_quota INTEGER NOT NULL DEFAULT 10,
  grant_persona_quota INTEGER NOT NULL DEFAULT 2,
  max_per_user INTEGER NOT NULL DEFAULT 1,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS redeem_codes (
  code TEXT PRIMARY KEY,
  batch_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unused', -- unused | redeemed | revoked
  redeemed_by_user_id INTEGER,
  redeemed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (batch_code) REFERENCES redeem_batches(batch_code),
  FOREIGN KEY (redeemed_by_user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_redeem_codes_batch ON redeem_codes(batch_code, status);

CREATE TABLE IF NOT EXISTS redeem_attempts (
  user_id INTEGER PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS orders (
  order_no TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  sku_id TEXT NOT NULL,
  sku_title TEXT NOT NULL,
  amount_fen INTEGER NOT NULL,
  credits_grant INTEGER NOT NULL DEFAULT 0,
  voice_slots_grant INTEGER NOT NULL DEFAULT 0,
  grant_tier TEXT NOT NULL DEFAULT '',
  grant_ip_quota INTEGER NOT NULL DEFAULT 0,
  grant_persona_quota INTEGER NOT NULL DEFAULT 0,
  pay_channel TEXT NOT NULL DEFAULT 'wx_vpay', -- wx_vpay
  status TEXT NOT NULL DEFAULT 'pending', -- pending | paid | closed | refunded
  wx_transaction_id TEXT NOT NULL DEFAULT '',
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS persona_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  track_id TEXT NOT NULL DEFAULT 'edu',
  city TEXT NOT NULL DEFAULT '',
  role_desc TEXT NOT NULL DEFAULT '',
  hook_prefix TEXT NOT NULL DEFAULT '',
  cta_suffix TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS render_tasks (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  track_id TEXT NOT NULL DEFAULT 'edu',
  style_id TEXT NOT NULL,
  aspect_ratio TEXT NOT NULL DEFAULT '9:16', -- 9:16 | 16:9
  title TEXT NOT NULL,
  script_text TEXT NOT NULL,
  voice_id TEXT NOT NULL DEFAULT 'zh_female_warm',
  speech_rate REAL NOT NULL DEFAULT 1.0,
  bgm_enabled INTEGER NOT NULL DEFAULT 1,
  persona_card_id INTEGER,
  ip_photo_urls_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'queued', -- queued | scripting | rendering | completed | failed
  progress INTEGER NOT NULL DEFAULT 0,
  stage_label TEXT NOT NULL DEFAULT '排队等待渲染',
  priority INTEGER NOT NULL DEFAULT 0,
  estimated_seconds INTEGER NOT NULL,
  frozen_credits INTEGER NOT NULL,
  actual_seconds INTEGER,
  actual_credits INTEGER,
  refunded_credits INTEGER NOT NULL DEFAULT 0,
  video_url TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  publish_titles_json TEXT NOT NULL DEFAULT '[]',
  error_message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_render_tasks_user ON render_tasks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_render_tasks_queue ON render_tasks(status, priority DESC, created_at ASC);
