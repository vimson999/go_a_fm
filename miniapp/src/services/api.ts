import Taro from '@tarojs/taro';
import type {
  BootstrapPayload,
  RenderTask,
  ResourceCopyItem,
  SeedBatchSummary,
  StyleId,
  TrackId,
  UserProfile,
} from '../types/domain';

declare const API_BASE_URL: string;

const TOKEN_KEY = 'go_a_fm_token';
const BASE_URL = typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : 'http://127.0.0.1:8787/api';

export function getStoredToken(): string {
  try {
    return Taro.getStorageSync(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string): void {
  Taro.setStorageSync(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  Taro.removeStorageSync(TOKEN_KEY);
}

async function request<T>(
  path: string,
  method: 'GET' | 'POST' = 'GET',
  data?: Record<string, unknown>,
): Promise<T> {
  const token = getStoredToken();
  const res = await Taro.request({
    url: `${BASE_URL}${path}`,
    method,
    data,
    header: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.statusCode >= 200 && res.statusCode < 300) {
    return res.data as T;
  }

  const errPayload = (res.data || {}) as { error?: string; message?: string };
  throw new Error(errPayload.message || errPayload.error || `请求失败 (${res.statusCode})`);
}

export const api = {
  getBootstrap(track: TrackId = 'edu') {
    return request<BootstrapPayload>(`/public/bootstrap?track=${track}`);
  },

  getResources(track: TrackId, category?: string) {
    const query = category ? `?track=${track}&category=${category}` : `?track=${track}`;
    return request<{ track: TrackId; items: ResourceCopyItem[] }>(`/public/resources${query}`);
  },

  estimateCredits(scriptText: string, styleId: StyleId, speechRate = 1.0) {
    return request<{ estimatedSeconds: number; frozenCredits: number }>('/public/estimate', 'POST', {
      scriptText,
      styleId,
      speechRate,
    });
  },

  async loginWithWechat(nickname?: string) {
    const loginRes = await Taro.login();
    const res = await request<{ token: string; user: UserProfile; isNewUser: boolean }>(
      '/auth/wx-login',
      'POST',
      { code: loginRes.code || `dev_${Date.now()}`, nickname },
    );
    setStoredToken(res.token);
    return res;
  },

  getMe() {
    return request<{ user: UserProfile; seedBatch: SeedBatchSummary | null }>('/me');
  },

  getRedeemStatus() {
    return request<{
      batch: SeedBatchSummary | null;
      history: Array<{ code: string; title: string; credits_per_code: number; redeemed_at: string }>;
    }>('/redeem/status');
  },

  redeemCode(code: string) {
    return request<{
      code: string;
      batchTitle: string;
      creditsGranted: number;
      user: UserProfile;
    }>('/redeem', 'POST', { code });
  },

  rewriteScript(payload: {
    rawText: string;
    trackId: TrackId;
    hookStyle?: string;
    targetDurationSec?: number;
  }) {
    return request<{
      hook: string;
      scriptText: string;
      suggestedTitles: string[];
      estimatedSeconds: number;
    }>('/scripts/rewrite', 'POST', payload);
  },

  createTask(payload: {
    trackId: TrackId;
    styleId: StyleId;
    aspectRatio: '9:16' | '16:9';
    scriptText: string;
    voiceId: string;
    speechRate: number;
    bgmEnabled: boolean;
  }) {
    return request<{ task: RenderTask; balanceAfter: number }>('/tasks', 'POST', payload);
  },

  listTasks(status = 'all') {
    return request<{ items: RenderTask[] }>(`/tasks?status=${status}`);
  },

  getTask(taskId: string) {
    return request<{ task: RenderTask }>(`/tasks/${taskId}`);
  },

  /**
   * Create WeChat Official Virtual Payment order and invoke `wx.requestVirtualPayment`.
   */
  async purchaseWithVirtualPayment(skuId: string) {
    const order = await request<{
      orderNo: string;
      mode: 'short_series_goods';
      env: number;
      signData: string;
      paySig: string;
      signature: string;
      amountFen: number;
      skuTitle: string;
    }>('/payments/virtual/create', 'POST', { skuId });

    const wxGlobal = (globalThis as unknown as { wx?: { requestVirtualPayment?: Function } }).wx;
    if (wxGlobal && typeof wxGlobal.requestVirtualPayment === 'function') {
      await new Promise<void>((resolve, reject) => {
        wxGlobal.requestVirtualPayment!({
          signData: order.signData,
          paySig: order.paySig,
          signature: order.signature,
          mode: order.mode,
          success: () => resolve(),
          fail: (err: { errMsg?: string }) => reject(new Error(err?.errMsg || '支付已取消或失败')),
        });
      });
    }

    return order;
  },
};
