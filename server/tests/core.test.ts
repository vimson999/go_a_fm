import assert from 'node:assert/strict';
import test from 'node:test';
import { createDatabase } from '../src/db/database.js';
import { loginWithWebAccount, loginWithWechatCode, getUserById } from '../src/services/authService.js';
import { ensureSeedBatch20, redeemCodeForUser } from '../src/services/redeemService.js';
import { createVirtualPaymentOrder, settlePaidOrder } from '../src/services/paymentService.js';
import {
  claimNextQueuedTask,
  completeRenderTask,
  createRenderTask,
  failRenderTask,
} from '../src/services/taskService.js';

test('registration bonus + 20 limited seed codes + anti-abuse guards', async () => {
  const db = createDatabase(':memory:');
  const { batch, codes } = ensureSeedBatch20(db);

  assert.equal(batch.maxCodes, 20);
  assert.equal(batch.totalGenerated, 20);
  assert.equal(codes.length, 20);

  // Calling again must stay idempotent at exactly 20 codes
  const second = ensureSeedBatch20(db);
  assert.equal(second.codes.length, 20);

  // New user gets 150 bonus credits
  const u1 = await loginWithWechatCode(db, 'wx_code_user_1', '测试老师');
  assert.equal(u1.isNewUser, true);
  assert.equal(u1.user.credits_balance, 150);

  // Redeem code #1 -> +300 credits & upgrade tier to entry
  const r1 = redeemCodeForUser(db, u1.user.id, codes[0].code);
  assert.equal(r1.creditsGranted, 300);
  assert.equal(r1.user.credits_balance, 450);
  assert.equal(r1.user.tier, 'entry');

  // Same user trying a 2nd code from the same batch must be blocked
  assert.throws(() => redeemCodeForUser(db, u1.user.id, codes[1].code), /BATCH_USER_LIMIT_REACHED/);

  // Another user trying the already-used code #1 must be blocked
  const u2 = await loginWithWechatCode(db, 'wx_code_user_2', '财经博主');
  assert.throws(() => redeemCodeForUser(db, u2.user.id, codes[0].code), /REDEEM_CODE_ALREADY_USED/);

  // Another user can redeem code #2 cleanly
  const r2 = redeemCodeForUser(db, u2.user.id, codes[1].code);
  assert.equal(r2.user.credits_balance, 450);
});

test('WeChat Virtual Payment order creation + idempotent settlement + once-per-user entry pack', async () => {
  const db = createDatabase(':memory:');
  const { user } = await loginWithWechatCode(db, 'wx_pay_user', '付费用户');
  assert.equal(user.credits_balance, 150);

  // Create ¥39 entry pack order
  const payParams = createVirtualPaymentOrder(db, user.id, 'entry_39');
  assert.equal(payParams.amountFen, 3900);
  assert.ok(payParams.paySig.length === 64);

  // First webhook settlement grants +250 credits
  const s1 = settlePaidOrder(db, payParams.orderNo, 'wx_tx_001');
  assert.equal(s1.alreadyPaid, false);
  assert.equal(s1.user.credits_balance, 400);
  assert.equal(s1.user.entry_pack_purchased, 1);

  // Duplicate webhook retry must be strictly idempotent (no double credit)
  const s2 = settlePaidOrder(db, payParams.orderNo, 'wx_tx_001');
  assert.equal(s2.alreadyPaid, true);
  assert.equal(s2.user.credits_balance, 400);

  // Buying once-per-user entry_39 again must fail
  assert.throws(() => createVirtualPaymentOrder(db, user.id, 'entry_39'), /SKU_ONCE_PER_USER_LIMIT/);

  // Buying voice clone ¥199 grants 1 voice slot
  const voiceOrder = createVirtualPaymentOrder(db, user.id, 'voice_clone_199');
  const sVoice = settlePaidOrder(db, voiceOrder.orderNo, 'wx_tx_002');
  assert.equal(sVoice.user.voice_clone_slots, 1);
  assert.equal(sVoice.user.credits_balance, 400);
});

test('Render task freeze -> settle by actual duration (多退少不补) -> failure full refund', async () => {
  const db = createDatabase(':memory:');
  const { user } = await loginWithWechatCode(db, 'wx_render_user', '出片用户');
  // Initial balance = 150

  // 36 chars * 14 = 504 chars -> ceil(504/4.15)=122s -> ceil(122/60*10)=21 frozen credits
  const script = '这是一段用于测试自动出片系统按真实时长结算多退少不补规则的口播文案内容。'.repeat(14);
  const created = createRenderTask(db, user.id, {
    trackId: 'finance',
    styleId: 'structured_ppt',
    scriptText: script,
  });
  assert.equal(created.task.frozen_credits, 21);
  assert.equal(created.balanceAfter, 129);

  const claimed = claimNextQueuedTask(db);
  assert.equal(claimed?.id, created.task.id);

  // Suppose actual rendered video is 72 seconds -> 12 credits -> auto-refund 9 credits ("多退")
  const completed = completeRenderTask(db, created.task.id, {
    actualSeconds: 72,
    videoUrl: 'https://cdn.example.com/out.mp4',
    coverUrl: 'https://cdn.example.com/cover.jpg',
    publishTitles: ['标题1', '标题2'],
  });
  assert.equal(completed.actual_credits, 12);
  assert.equal(completed.refunded_credits, 9);
  assert.equal(getUserById(db, user.id)?.credits_balance, 138);

  // Test "少不补": if actual duration exceeds estimate, cap settled credits at frozen_credits
  const shortScript = '这是一段较短的测试口播文案内容，用于验证超长成片不额外追扣积分。'.repeat(2);
  const createdCap = createRenderTask(db, user.id, {
    trackId: 'edu',
    styleId: 'keyword_poster',
    scriptText: shortScript,
  });
  const frozenCap = createdCap.task.frozen_credits;
  const balAfterFreezeCap = 138 - frozenCap;
  const completedCap = completeRenderTask(db, createdCap.task.id, {
    actualSeconds: 300, // far above estimate
    videoUrl: 'https://cdn.example.com/cap.mp4',
  });
  assert.equal(completedCap.actual_credits, frozenCap);
  assert.equal(completedCap.refunded_credits, 0);
  assert.equal(getUserById(db, user.id)?.credits_balance, balAfterFreezeCap);

  // Now test task failure -> 100% full refund
  const created2 = createRenderTask(db, user.id, {
    trackId: 'edu',
    styleId: 'cinema_montage',
    scriptText: script,
  });
  const frozen2 = created2.task.frozen_credits;
  assert.equal(getUserById(db, user.id)?.credits_balance, balAfterFreezeCap - frozen2);

  const failed = failRenderTask(db, created2.task.id, 'TTS timeout');
  assert.equal(failed.refunded_credits, frozen2);
  assert.equal(getUserById(db, user.id)?.credits_balance, balAfterFreezeCap);
});

test('Web account login is deterministic, grants bonus, and supports seed redeem', () => {
  const db = createDatabase(':memory:');
  const { codes } = ensureSeedBatch20(db);

  const first = loginWithWebAccount(db, '13800138000', '张老师');
  assert.equal(first.isNewUser, true);
  assert.equal(first.user.credits_balance, 150);
  assert.equal(first.user.nickname, '张老师');

  const again = loginWithWebAccount(db, ' 13800138000 ');
  assert.equal(again.isNewUser, false);
  assert.equal(again.user.id, first.user.id);

  const redeemed = redeemCodeForUser(db, first.user.id, codes[0].code);
  assert.equal(redeemed.user.credits_balance, 450);

  assert.throws(() => loginWithWebAccount(db, 'a'), /INVALID_ACCOUNT/);
});
