import type { TrackId } from '../domain/catalog.js';

export interface RewriteRequest {
  rawText: string;
  trackId: TrackId;
  hookStyle?: 'counter_intuitive' | 'pain_point' | 'list_3' | 'deep_insight';
  targetDurationSec?: number;
  personaPrefix?: string;
  personaCta?: string;
}

export interface RewriteResult {
  hook: string;
  scriptText: string;
  suggestedTitles: string[];
  estimatedSeconds: number;
}

const HOOK_MAP: Record<string, Record<TrackId, string>> = {
  counter_intuitive: {
    edu: '很多家长以为多刷题就能提分，其实真正拉开差距的是下面这三件事。',
    health: '别再一觉得累就乱吃补品了，先把身体的这三个基础信号看懂。',
    finance: '市场每次剧烈波动，真正决定节奏的都不是新闻情绪，而是这两个底层指标。',
    knowledge: '越拼命追热点拍视频，反而越难变现？先听完这三句大实话。',
  },
  pain_point: {
    edu: '家有中小学生的注意了，如果孩子总是写作业磨蹭、一考就丢分，先别急着发火。',
    health: '如果你最近总觉得睡不好、白天犯困没精神，花一分钟对照检查这三点。',
    finance: '手里拿着资金不知道怎么配置，怕追高又怕踏空？今天把核心逻辑拆透。',
    knowledge: '发了几十条视频还是没咨询没成交？问题大概率出在开头和定位上。',
  },
  list_3: {
    edu: '只花一分钟，帮你把这学期最关键的三个提分动作一次讲透。',
    health: '每天坚持做好下面这三件小事，比花冤枉钱有效得多。',
    finance: '把最新研报浓缩成三条普通人也能直接看懂的硬核结论。',
    knowledge: '做知识口播号想要稳定获客，照着这三个步骤走就够了。',
  },
  deep_insight: {
    edu: '看懂今年升学与学习的底层逻辑，你才不会在关键节点白忙活。',
    health: '真正懂养生的人，从来不是临时抱佛脚，而是先把日常节律调顺。',
    finance: '跳过表面涨跌，我们直接看机构研报里最核心的三组数据。',
    knowledge: '同样讲干货，为什么有人一条视频就出单？核心区别在于结构设计。',
  },
};

/**
 * MVP deterministic script rewriter placeholder.
 * Plug in Gemini / OpenAI / existing rv-script-planner LLM call here when API keys are configured.
 */
export function rewriteToSpokenScript(req: RewriteRequest): RewriteResult {
  const cleaned = req.rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();

  const track: TrackId = (['edu', 'health', 'finance', 'knowledge'] as const).includes(req.trackId)
    ? req.trackId
    : 'edu';
  const styleKey = req.hookStyle || 'counter_intuitive';
  const hook = req.personaPrefix?.trim() || HOOK_MAP[styleKey]?.[track] || HOOK_MAP.counter_intuitive.edu;

  const sentences = cleaned
    .split(/[。！？!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6)
    .slice(0, 6);

  const body =
    sentences.length > 0
      ? sentences
          .map((s, idx) => (idx < 3 ? `第${idx + 1}，${s}。` : `${s}。`))
          .join('')
      : cleaned;

  const cta = req.personaCta?.trim() || '点赞收藏，照着做一遍效果立竿见影。';
  const scriptText = `${hook}${body}${cta}`;
  const estimatedSeconds = Math.max(20, Math.ceil(scriptText.length / 4.15));

  const titleSeed = (sentences[0] || cleaned).slice(0, 18);
  const suggestedTitles = [
    `别再踩坑了！${titleSeed}`,
    `1分钟讲透：${titleSeed}`,
    `建议收藏｜${titleSeed}，很多人现在才知道`,
  ];

  return {
    hook,
    scriptText,
    suggestedTitles,
    estimatedSeconds,
  };
}
