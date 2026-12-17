import crypto from 'node:crypto';
import { config } from '../config.js';
import { withTransaction, type AppDatabase } from '../db/database.js';
import { getSkuById } from '../domain/catalog.js';
import { adjustCreditsInTx, higherTier } from './creditService.js';
import { getUserById, type UserProfile } from './authService.js';

export interface VirtualPaymentClientParams {
  orderNo: string;
  mode: 'short_series_goods';
  env: number;
  signData: string;
  paySig: string;
  signature: string;
  amountFen: number;
  skuTitle: string;
}

function generateOrderNo(): string {
  const ts = Date.now().toString();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AFM${ts}${rand}`;
}

/**
 * Compute WeChat Mini Program Virtual Payment `paySig`
 * paySig = HMAC-SHA256(appKey, "requestVirtualPayment&" + signData)
 */
export function computeVirtualPaySig(signData: string, appKey: string): string {
  return crypto
    .createHmac('sha256', appKey || 'dev-vpay-app-key')
    .update(`requestVirtualPayment&${signData}`)
    .digest('hex');
}

/**
 * Create a pending order and return signed parameters for `wx.requestVirtualPayment`.
 */
export function createVirtualPaymentOrder(
  db: AppDatabase,
  userId: number,
  skuId: string,
  sessionKey = '',
): VirtualPaymentClientParams {
  const sku = getSkuById(skuId);
  if (!sku) {
    throw new Error('SKU_NOT_FOUND');
  }

  const user = getUserById(db, userId);
  if (!user) {
    throw new Error('USER_NOT_FOUND');
  }

  if (sku.oncePerUser && user.entry_pack_purchased === 1) {
    throw new Error('SKU_ONCE_PER_USER_LIMIT');
  }

  const orderNo = generateOrderNo();

  db.prepare(
    `INSERT INTO orders (
      order_no, user_id, sku_id, sku_title, amount_fen,
      credits_grant, voice_slots_grant, grant_tier, grant_ip_quota, grant_persona_quota,
      pay_channel, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'wx_vpay', 'pending')`,
  ).run(
    orderNo,
    userId,
    sku.id,
    sku.title,
    sku.amountFen,
    sku.creditsGrant,
    sku.voiceSlotsGrant,
    sku.grantTier,
    sku.grantIpQuota,
    sku.grantPersonaQuota,
  );

  const signPayload = {
    offerId: config.wx.vpayOfferId || 'DEV_OFFER_ID',
    buyQuantity: 1,
    env: config.wx.vpayEnv,
    currencyType: config.wx.vpayCurrency,
    productId: sku.id,
    goodsPrice: sku.amountFen,
    outTradeNo: orderNo,
    attach: JSON.stringify({ userId, skuId: sku.id }),
  };

  const signData = JSON.stringify(signPayload);
  const paySig = computeVirtualPaySig(signData, config.wx.vpayAppKey);
  const signature = crypto
    .createHmac('sha256', sessionKey || config.jwtSecret)
    .update(signData)
    .digest('hex');

  return {
    orderNo,
    mode: 'short_series_goods',
    env: config.wx.vpayEnv,
    signData,
    paySig,
    signature,
    amountFen: sku.amountFen,
    skuTitle: sku.title,
  };
}

/**
 * Idempotently mark an order as paid and deliver credits / voice slots / tier entitlements.
 * Safe to invoke multiple times from WeChat virtual payment webhook retries.
 */
export function settlePaidOrder(
  db: AppDatabase,
  orderNo: string,
  wxTransactionId: string,
): { alreadyPaid: boolean; orderNo: string; user: UserProfile } {
  return withTransaction(db, () => {
    const order = db
      .prepare('SELECT * FROM orders WHERE order_no = ?')
      .get(orderNo) as
      | {
          order_no: string;
          user_id: number;
          sku_id: string;
          sku_title: string;
          amount_fen: number;
          credits_grant: number;
          voice_slots_grant: number;
          grant_tier: string;
          grant_ip_quota: number;
          grant_persona_quota: number;
          status: string;
        }
      | undefined;

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (order.status === 'paid') {
      return {
        alreadyPaid: true,
        orderNo: order.order_no,
        user: getUserById(db, order.user_id)!,
      };
    }

    const updated = db
      .prepare(
        `UPDATE orders
         SET status = 'paid', wx_transaction_id = ?, paid_at = datetime('now')
         WHERE order_no = ? AND status = 'pending'`,
      )
      .run(wxTransactionId, orderNo);

    if (updated.changes !== 1) {
      return {
        alreadyPaid: true,
        orderNo: order.order_no,
        user: getUserById(db, order.user_id)!,
      };
    }

    if (order.credits_grant > 0) {
      adjustCreditsInTx(db, {
        userId: order.user_id,
        delta: order.credits_grant,
        reason: 'PAY_RECHARGE',
        refType: 'order',
        refId: order.order_no,
        note: `微信虚拟支付购买：${order.sku_title}`,
      });
    }

    const user = getUserById(db, order.user_id)!;
    const nextTier = order.grant_tier ? higherTier(user.tier, order.grant_tier) : user.tier;
    const nextIpQuota = Math.max(user.ip_photo_quota, order.grant_ip_quota);
    const nextPersonaQuota = Math.max(user.persona_quota, order.grant_persona_quota);
    const nextVoiceSlots = user.voice_clone_slots + order.voice_slots_grant;
    const nextEntryFlag = order.sku_id === 'entry_39' ? 1 : user.entry_pack_purchased;

    db.prepare(
      `UPDATE users
       SET tier = ?, ip_photo_quota = ?, persona_quota = ?,
           voice_clone_slots = ?, entry_pack_purchased = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(nextTier, nextIpQuota, nextPersonaQuota, nextVoiceSlots, nextEntryFlag, order.user_id);

    return {
      alreadyPaid: false,
      orderNo: order.order_no,
      user: getUserById(db, order.user_id)!,
    };
  });
}

export function listUserOrders(db: AppDatabase, userId: number, limit = 30) {
  return db
    .prepare(
      `SELECT order_no, sku_id, sku_title, amount_fen, credits_grant, voice_slots_grant,
              status, pay_channel, paid_at, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(userId, limit);
}
