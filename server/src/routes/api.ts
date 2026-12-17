import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from '../config.js';
import type { AppDatabase } from '../db/database.js';
import {
  INITIAL_RESOURCES,
  PRICING_SKUS,
  SYSTEM_VOICES,
  TRACKS,
  VIDEO_STYLES,
  type TrackId,
} from '../domain/catalog.js';
import { calculateFrozenCredits, estimateDurationSeconds } from '../domain/pricing.js';
import { getUserById, loginWithWebAccount, loginWithWechatCode, verifyToken } from '../services/authService.js';
import { listCreditLedger } from '../services/creditService.js';
import { saveIpPhotoFromDataUrl } from '../services/uploadService.js';
import {
  createVirtualPaymentOrder,
  listUserOrders,
  settlePaidOrder,
} from '../services/paymentService.js';
import {
  getSeedBatchPublicStatus,
  listUserRedemptions,
  redeemCodeForUser,
} from '../services/redeemService.js';
import { rewriteToSpokenScript } from '../services/rewriteService.js';
import {
  claimNextQueuedTask,
  completeRenderTask,
  createRenderTask,
  failRenderTask,
  getUserTaskById,
  listUserTasks,
  updateTaskProgress,
} from '../services/taskService.js';

interface AuthedRequest extends Request {
  userId?: number;
}

const ERROR_HTTP_MAP: Record<string, { status: number; message: string }> = {
  USER_NOT_FOUND: { status: 404, message: '用户不存在' },
  INVALID_ACCOUNT: { status: 400, message: '请输入 2~64 位的手机号、微信号或账号名' },
  INVALID_IMAGE_TYPE: { status: 400, message: '仅支持 JPG、PNG 或 WEBP 格式图片' },
  IMAGE_TOO_LARGE: { status: 413, message: '单张图片大小请控制在 5MB 以内' },
  INSUFFICIENT_CREDITS: { status: 402, message: '积分余额不足，请先充值或使用体验兑换码' },
  INVALID_CODE_FORMAT: { status: 400, message: '兑换码格式不正确' },
  REDEEM_TEMP_LOCKED: { status: 429, message: '输错次数过多，请 10 分钟后再试' },
  REDEEM_CODE_NOT_FOUND: { status: 404, message: '兑换码不存在，请核对后重试' },
  REDEEM_CODE_ALREADY_USED: { status: 409, message: '该兑换码已被使用' },
  REDEEM_CODE_EXPIRED: { status: 410, message: '该兑换码已过期' },
  BATCH_USER_LIMIT_REACHED: { status: 409, message: '你已领取过本批次体验兑换码，每人限领 1 次' },
  SKU_NOT_FOUND: { status: 404, message: '套餐商品不存在' },
  SKU_ONCE_PER_USER_LIMIT: { status: 409, message: '首单尝鲜包每人仅限购买 1 次' },
  ORDER_NOT_FOUND: { status: 404, message: '订单不存在' },
  SCRIPT_TOO_SHORT: { status: 400, message: '文案至少需要 20 个字' },
  SCRIPT_TOO_LONG: { status: 400, message: '单次文案请控制在 3,000 字以内' },
  INVALID_STYLE_ID: { status: 400, message: '不支持的视频风格' },
  TASK_NOT_FOUND: { status: 404, message: '任务不存在' },
};

function handleDomainError(res: Response, err: unknown) {
  const code = err instanceof Error ? err.message : 'INTERNAL_ERROR';
  const mapped = ERROR_HTTP_MAP[code];
  if (mapped) {
    return res.status(mapped.status).json({ error: code, message: mapped.message });
  }
  return res.status(500).json({ error: 'INTERNAL_ERROR', message: code });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: '请先登录后继续操作' });
  }
  req.userId = payload.uid;
  return next();
}

function requireWorkerAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers['x-worker-token'] || '';
  if (token !== config.workerToken) {
    return res.status(403).json({ error: 'FORBIDDEN_WORKER', message: 'Worker 认证失败' });
  }
  return next();
}

export function createApiRouter(db: AppDatabase) {
  const router = express.Router();

  // ---- Health & Public Catalog (Guest-friendly for WeChat Mini Program review) ----
  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'go_a_fm', time: new Date().toISOString() });
  });

  router.get('/public/bootstrap', (req, res) => {
    const trackParam = String(req.query.track || 'edu') as TrackId;
    const activeTrack = TRACKS.some((t) => t.id === trackParam) ? trackParam : 'edu';
    const seedBatch = getSeedBatchPublicStatus(db);
    res.json({
      activeTrack,
      tracks: TRACKS,
      styles: VIDEO_STYLES,
      voices: SYSTEM_VOICES,
      pricingSkus: PRICING_SKUS,
      seedBatch,
      newUserBonusCredits: config.newUserBonusCredits,
      stats: {
        recent7DaysVideos: 3180,
      },
      complianceNotice:
        '本服务使用深度合成和生成式人工智能技术辅助生成文案、配音、图片或视频。生成页面及导出作品会展示“AI辅助生成”标识，请用户在发布前核对内容并遵守相关法律法规。',
    });
  });

  router.get('/public/resources', (req, res) => {
    const track = String(req.query.track || 'edu');
    const category = req.query.category ? String(req.query.category) : '';
    const items = INITIAL_RESOURCES.filter(
      (item) => item.trackId === track && (!category || item.category === category),
    );
    res.json({ track, items });
  });

  router.post('/public/estimate', (req, res) => {
    try {
      const scriptText = String(req.body?.scriptText || '');
      const styleId = String(req.body?.styleId || 'keyword_poster');
      const speechRate = Number(req.body?.speechRate || 1.0);
      const estimatedSeconds = estimateDurationSeconds(scriptText, speechRate);
      const frozenCredits = calculateFrozenCredits(estimatedSeconds, styleId);
      res.json({ estimatedSeconds, frozenCredits });
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  // ---- Auth ----
  router.post('/auth/wx-login', async (req, res) => {
    try {
      const code = String(req.body?.code || '').trim();
      const nickname = req.body?.nickname ? String(req.body.nickname) : undefined;
      if (!code) {
        return res.status(400).json({ error: 'MISSING_CODE', message: '缺少微信登录 code' });
      }
      const result = await loginWithWechatCode(db, code, nickname);
      return res.json(result);
    } catch (err) {
      return handleDomainError(res, err);
    }
  });

  router.post('/auth/web-login', (req, res) => {
    try {
      const account = String(req.body?.account || '').trim();
      const nickname = req.body?.nickname ? String(req.body.nickname) : undefined;
      const result = loginWithWebAccount(db, account, nickname);
      return res.json(result);
    } catch (err) {
      return handleDomainError(res, err);
    }
  });

  router.post('/uploads/ip-photo', requireAuth, (req: AuthedRequest, res) => {
    try {
      const dataUrl = String(req.body?.dataUrl || '');
      const saved = saveIpPhotoFromDataUrl(req.userId!, dataUrl);
      return res.status(201).json(saved);
    } catch (err) {
      return handleDomainError(res, err);
    }
  });

  router.get('/me', requireAuth, (req: AuthedRequest, res) => {
    const user = getUserById(db, req.userId!);
    if (!user) {
      return res.status(404).json({ error: 'USER_NOT_FOUND', message: '用户不存在' });
    }
    const seedBatch = getSeedBatchPublicStatus(db);
    return res.json({ user, seedBatch });
  });

  router.get('/me/ledger', requireAuth, (req: AuthedRequest, res) => {
    const items = listCreditLedger(db, req.userId!, 50);
    res.json({ items });
  });

  // ---- Redeem Codes (Limited 20 Free-Trial Codes) ----
  router.get('/redeem/status', requireAuth, (req: AuthedRequest, res) => {
    const batch = getSeedBatchPublicStatus(db);
    const history = listUserRedemptions(db, req.userId!);
    res.json({ batch, history });
  });

  router.post('/redeem', requireAuth, (req: AuthedRequest, res) => {
    try {
      const code = String(req.body?.code || '');
      const result = redeemCodeForUser(db, req.userId!, code);
      res.json(result);
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  // ---- WeChat Official Mini Program Virtual Payment ----
  router.post('/payments/virtual/create', requireAuth, (req: AuthedRequest, res) => {
    try {
      const skuId = String(req.body?.skuId || '');
      const paymentParams = createVirtualPaymentOrder(db, req.userId!, skuId);
      res.json(paymentParams);
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  router.get('/payments/orders', requireAuth, (req: AuthedRequest, res) => {
    const items = listUserOrders(db, req.userId!, 30);
    res.json({ items });
  });

  // WeChat Virtual Payment Server Webhook Callback
  router.post('/payments/virtual/notify', (req, res) => {
    try {
      const orderNo = String(req.body?.outTradeNo || req.body?.orderNo || '');
      const wxTransactionId = String(req.body?.transactionId || req.body?.wxTransactionId || `vpay_${Date.now()}`);
      if (!orderNo) {
        return res.status(400).json({ error: 'MISSING_ORDER_NO' });
      }
      // TODO: In production, verify WeChat Virtual Payment webhook signature using WX_VPAY_APP_KEY
      const settled = settlePaidOrder(db, orderNo, wxTransactionId);
      return res.json({ errcode: 0, errmsg: 'ok', settled });
    } catch (err) {
      return handleDomainError(res, err);
    }
  });

  // Dev-only sandbox confirmation helper (disabled in production)
  if (config.isDev) {
    router.post('/payments/virtual/dev-confirm', requireAuth, (req: AuthedRequest, res) => {
      try {
        const orderNo = String(req.body?.orderNo || '');
        const settled = settlePaidOrder(db, orderNo, `dev_vpay_${Date.now()}`);
        res.json(settled);
      } catch (err) {
        handleDomainError(res, err);
      }
    });
  }

  // ---- AI Script Rewrite ----
  router.post('/scripts/rewrite', requireAuth, (req: AuthedRequest, res) => {
    try {
      const rawText = String(req.body?.rawText || '').trim();
      if (rawText.length < 15) {
        return res.status(400).json({ error: 'RAW_TEXT_TOO_SHORT', message: '请输入至少 15 字的原始素材' });
      }
      const result = rewriteToSpokenScript({
        rawText,
        trackId: (req.body?.trackId || 'edu') as TrackId,
        hookStyle: req.body?.hookStyle,
        targetDurationSec: req.body?.targetDurationSec,
        personaPrefix: req.body?.personaPrefix,
        personaCta: req.body?.personaCta,
      });
      return res.json(result);
    } catch (err) {
      return handleDomainError(res, err);
    }
  });

  // ---- Render Tasks (User Endpoints) ----
  router.post('/tasks', requireAuth, (req: AuthedRequest, res) => {
    try {
      const result = createRenderTask(db, req.userId!, {
        trackId: String(req.body?.trackId || 'edu'),
        styleId: String(req.body?.styleId || 'keyword_poster'),
        aspectRatio: req.body?.aspectRatio === '16:9' ? '16:9' : '9:16',
        title: req.body?.title ? String(req.body.title) : undefined,
        scriptText: String(req.body?.scriptText || ''),
        voiceId: req.body?.voiceId ? String(req.body.voiceId) : undefined,
        speechRate: req.body?.speechRate ? Number(req.body.speechRate) : 1.0,
        bgmEnabled: req.body?.bgmEnabled !== false,
        personaCardId: req.body?.personaCardId ? Number(req.body.personaCardId) : null,
        ipPhotoUrls: Array.isArray(req.body?.ipPhotoUrls) ? req.body.ipPhotoUrls.map(String) : [],
      });
      res.status(201).json(result);
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  router.get('/tasks', requireAuth, (req: AuthedRequest, res) => {
    const status = req.query.status ? String(req.query.status) : 'all';
    const items = listUserTasks(db, req.userId!, status, 30);
    res.json({ items });
  });

  router.get('/tasks/:taskId', requireAuth, (req: AuthedRequest, res) => {
    const task = getUserTaskById(db, req.userId!, String(req.params.taskId));
    if (!task) {
      return res.status(404).json({ error: 'TASK_NOT_FOUND', message: '作品记录不存在' });
    }
    return res.json({ task });
  });

  // ---- Worker Queue Endpoints (Protected by X-Worker-Token) ----
  router.post('/worker/claim', requireWorkerAuth, (_req, res) => {
    const task = claimNextQueuedTask(db);
    res.json({ task });
  });

  router.post('/worker/tasks/:taskId/progress', requireWorkerAuth, (req, res) => {
    try {
      const status = req.body?.status === 'rendering' ? 'rendering' : 'scripting';
      const progress = Number(req.body?.progress || 30);
      const stageLabel = String(req.body?.stageLabel || '渲染处理中');
      const task = updateTaskProgress(db, String(req.params.taskId), status, progress, stageLabel);
      res.json({ task });
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  router.post('/worker/tasks/:taskId/complete', requireWorkerAuth, (req, res) => {
    try {
      const task = completeRenderTask(db, String(req.params.taskId), {
        actualSeconds: Number(req.body?.actualSeconds || 60),
        videoUrl: String(req.body?.videoUrl || ''),
        coverUrl: req.body?.coverUrl ? String(req.body.coverUrl) : '',
        publishTitles: Array.isArray(req.body?.publishTitles)
          ? req.body.publishTitles.map(String)
          : [],
      });
      res.json({ task });
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  router.post('/worker/tasks/:taskId/fail', requireWorkerAuth, (req, res) => {
    try {
      const errorMessage = String(req.body?.errorMessage || '渲染节点异常');
      const task = failRenderTask(db, String(req.params.taskId), errorMessage);
      res.json({ task });
    } catch (err) {
      handleDomainError(res, err);
    }
  });

  return router;
}
