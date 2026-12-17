import crypto from 'node:crypto';
import { withTransaction, type AppDatabase } from '../db/database.js';
import { getStyleById } from '../domain/catalog.js';
import {
  calculateActualSettlement,
  calculateFrozenCredits,
  estimateDurationSeconds,
} from '../domain/pricing.js';
import { adjustCreditsInTx } from './creditService.js';
import { getUserById } from './authService.js';

export interface CreateTaskInput {
  trackId: string;
  styleId: string;
  aspectRatio?: '9:16' | '16:9';
  title?: string;
  scriptText: string;
  voiceId?: string;
  speechRate?: number;
  bgmEnabled?: boolean;
  personaCardId?: number | null;
  ipPhotoUrls?: string[];
}

export interface RenderTaskRow {
  id: string;
  user_id: number;
  track_id: string;
  style_id: string;
  aspect_ratio: string;
  title: string;
  script_text: string;
  voice_id: string;
  speech_rate: number;
  bgm_enabled: number;
  persona_card_id: number | null;
  ip_photo_urls_json: string;
  status: string;
  progress: number;
  stage_label: string;
  priority: number;
  estimated_seconds: number;
  frozen_credits: number;
  actual_seconds: number | null;
  actual_credits: number | null;
  refunded_credits: number;
  video_url: string;
  cover_url: string;
  publish_titles_json: string;
  error_message: string;
  created_at: string;
  updated_at: string;
}

function tierToPriority(tier: string): number {
  if (tier === 'team') return 20;
  if (tier === 'pro') return 10;
  return 0;
}

export function createRenderTask(db: AppDatabase, userId: number, input: CreateTaskInput) {
  const scriptText = (input.scriptText || '').trim();
  if (scriptText.length < 20) {
    throw new Error('SCRIPT_TOO_SHORT');
  }
  if (scriptText.length > 3000) {
    throw new Error('SCRIPT_TOO_LONG');
  }

  const style = getStyleById(input.styleId);
  if (!style) {
    throw new Error('INVALID_STYLE_ID');
  }

  const speechRate = input.speechRate ?? 1.0;
  const estimatedSeconds = estimateDurationSeconds(scriptText, speechRate);
  const frozenCredits = calculateFrozenCredits(estimatedSeconds, style.id);
  const title =
    (input.title || '').trim() ||
    scriptText.replace(/[\r\n]+/g, ' ').slice(0, 22);
  const taskId = `tsk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  return withTransaction(db, () => {
    const user = getUserById(db, userId);
    if (!user) {
      throw new Error('USER_NOT_FOUND');
    }

    const { balanceAfter } = adjustCreditsInTx(db, {
      userId,
      delta: -frozenCredits,
      reason: 'TASK_FREEZE',
      refType: 'render_task',
      refId: taskId,
      note: `提交视频生成预扣（${style.name}，预估 ${estimatedSeconds}s）`,
    });

    db.prepare(
      `INSERT INTO render_tasks (
        id, user_id, track_id, style_id, aspect_ratio, title, script_text,
        voice_id, speech_rate, bgm_enabled, persona_card_id, ip_photo_urls_json,
        status, progress, stage_label, priority, estimated_seconds, frozen_credits
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 5, '已入队，等待分配渲染节点', ?, ?, ?)`,
    ).run(
      taskId,
      userId,
      input.trackId || 'edu',
      style.id,
      input.aspectRatio || '9:16',
      title,
      scriptText,
      input.voiceId || 'zh_female_warm',
      speechRate,
      input.bgmEnabled === false ? 0 : 1,
      input.personaCardId ?? null,
      JSON.stringify(input.ipPhotoUrls || []),
      tierToPriority(user.tier),
      estimatedSeconds,
      frozenCredits,
    );

    const task = db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(taskId) as unknown as RenderTaskRow;
    return { task, balanceAfter };
  });
}

export function listUserTasks(db: AppDatabase, userId: number, status?: string, limit = 30): RenderTaskRow[] {
  if (status && status !== 'all') {
    if (status === 'processing') {
      return db
        .prepare(
          `SELECT * FROM render_tasks
           WHERE user_id = ? AND status IN ('queued', 'scripting', 'rendering')
           ORDER BY created_at DESC LIMIT ?`,
        )
        .all(userId, limit) as unknown as RenderTaskRow[];
    }
    return db
      .prepare(
        `SELECT * FROM render_tasks
         WHERE user_id = ? AND status = ?
         ORDER BY created_at DESC LIMIT ?`,
      )
      .all(userId, status, limit) as unknown as RenderTaskRow[];
  }
  return db
    .prepare('SELECT * FROM render_tasks WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
    .all(userId, limit) as unknown as RenderTaskRow[];
}

export function getUserTaskById(db: AppDatabase, userId: number, taskId: string): RenderTaskRow | null {
  const row = db
    .prepare('SELECT * FROM render_tasks WHERE id = ? AND user_id = ?')
    .get(taskId, userId) as unknown as RenderTaskRow | undefined;
  return row ?? null;
}

/**
 * Worker claims the highest-priority oldest queued task atomically.
 */
export function claimNextQueuedTask(db: AppDatabase): RenderTaskRow | null {
  return withTransaction(db, () => {
    const candidate = db
      .prepare(
        `SELECT * FROM render_tasks
         WHERE status = 'queued'
         ORDER BY priority DESC, created_at ASC
         LIMIT 1`,
      )
      .get() as unknown as RenderTaskRow | undefined;

    if (!candidate) return null;

    const res = db
      .prepare(
        `UPDATE render_tasks
         SET status = 'scripting', progress = 15, stage_label = '智能语义分镜与配音准备中', updated_at = datetime('now')
         WHERE id = ? AND status = 'queued'`,
      )
      .run(candidate.id);

    if (res.changes !== 1) return null;
    return db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(candidate.id) as unknown as RenderTaskRow;
  });
}

export function updateTaskProgress(
  db: AppDatabase,
  taskId: string,
  status: 'scripting' | 'rendering',
  progress: number,
  stageLabel: string,
): RenderTaskRow {
  const clamped = Math.max(5, Math.min(98, Math.round(progress)));
  db.prepare(
    `UPDATE render_tasks
     SET status = ?, progress = ?, stage_label = ?, updated_at = datetime('now')
     WHERE id = ? AND status IN ('queued', 'scripting', 'rendering')`,
  ).run(status, clamped, stageLabel, taskId);

  const row = db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(taskId) as unknown as RenderTaskRow | undefined;
  if (!row) throw new Error('TASK_NOT_FOUND');
  return row;
}

/**
 * Complete task and settle credits by actual rendered duration ("多退少不补").
 */
export function completeRenderTask(
  db: AppDatabase,
  taskId: string,
  payload: {
    actualSeconds: number;
    videoUrl: string;
    coverUrl?: string;
    publishTitles?: string[];
  },
): RenderTaskRow {
  return withTransaction(db, () => {
    const task = db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(taskId) as unknown as RenderTaskRow | undefined;
    if (!task) throw new Error('TASK_NOT_FOUND');
    if (task.status === 'completed') return task;
    if (task.status === 'failed') throw new Error('TASK_ALREADY_FAILED');

    const { actualCredits, refundCredits } = calculateActualSettlement(
      payload.actualSeconds,
      task.style_id,
      task.frozen_credits,
    );

    if (refundCredits > 0) {
      adjustCreditsInTx(db, {
        userId: task.user_id,
        delta: refundCredits,
        reason: 'TASK_REFUND_DIFF',
        refType: 'render_task',
        refId: task.id,
        note: `按成片实长 ${payload.actualSeconds}s 结算，退还多余预扣 ${refundCredits} 积分`,
      });
    }

    db.prepare(
      `UPDATE render_tasks
       SET status = 'completed', progress = 100, stage_label = '渲染完成，已可保存相册',
           actual_seconds = ?, actual_credits = ?, refunded_credits = ?,
           video_url = ?, cover_url = ?, publish_titles_json = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
    ).run(
      payload.actualSeconds,
      actualCredits,
      refundCredits,
      payload.videoUrl,
      payload.coverUrl || '',
      JSON.stringify(payload.publishTitles || []),
      task.id,
    );

    return db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(task.id) as unknown as RenderTaskRow;
  });
}

/**
 * Mark task as failed and automatically refund 100% of frozen credits.
 */
export function failRenderTask(db: AppDatabase, taskId: string, errorMessage: string): RenderTaskRow {
  return withTransaction(db, () => {
    const task = db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(taskId) as unknown as RenderTaskRow | undefined;
    if (!task) throw new Error('TASK_NOT_FOUND');
    if (task.status === 'failed') return task;
    if (task.status === 'completed') throw new Error('TASK_ALREADY_COMPLETED');

    adjustCreditsInTx(db, {
      userId: task.user_id,
      delta: task.frozen_credits,
      reason: 'TASK_FAIL_REFUND',
      refType: 'render_task',
      refId: task.id,
      note: `生成失败自动退还预扣积分：${errorMessage.slice(0, 60)}`,
    });

    db.prepare(
      `UPDATE render_tasks
       SET status = 'failed', stage_label = '生成失败，预扣积分已退回',
           actual_credits = 0, refunded_credits = ?, error_message = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
    ).run(task.frozen_credits, errorMessage, task.id);

    return db.prepare('SELECT * FROM render_tasks WHERE id = ?').get(task.id) as unknown as RenderTaskRow;
  });
}
