export type TrackId = 'edu' | 'health' | 'finance' | 'knowledge';
export type StyleId = 'keyword_poster' | 'structured_ppt' | 'cinema_montage' | 'ip_photo_talk';
export type UserTier = 'free' | 'entry' | 'starter' | 'pro' | 'team';

export interface TrackConfig {
  id: TrackId;
  name: string;
  tagline: string;
  heroSubtitle: string;
}

export interface VideoStyleConfig {
  id: StyleId;
  name: string;
  tierLabel: '基础' | '进阶';
  creditsPerMinute: number;
  minCreditsPerTask: number;
  requiresIpPhotos?: boolean;
  description: string;
  suitableFor: string;
  accentGradient: [string, string];
  recommended?: boolean;
}

export interface VoiceConfig {
  id: string;
  name: string;
  gender: 'female' | 'male';
  sceneTag: string;
  sampleText: string;
}

export interface PricingSku {
  id: string;
  title: string;
  badge?: string;
  amountFen: number;
  originalAmountFen?: number;
  creditsGrant: number;
  voiceSlotsGrant: number;
  grantTier: UserTier | '';
  grantIpQuota: number;
  grantPersonaQuota: number;
  oncePerUser?: boolean;
  highlights: string[];
  estimatedMinutesNote: string;
}

export interface ResourceCopyItem {
  id: string;
  trackId: TrackId;
  category: 'topic' | 'copywriting' | 'hook';
  title: string;
  tag: string;
  summary: string;
  content: string;
}

export const TRACKS: TrackConfig[] = [
  {
    id: 'edu',
    name: '教育号',
    tagline: '升学政策 · 家庭教育 · 开学带货',
    heroSubtitle: '不用露脸、不学剪映，粘贴文案或政策图一键出高清教育口播视频。',
  },
  {
    id: 'health',
    name: '大健康',
    tagline: '养生科普 · 慢病提醒 · 营养指南',
    heroSubtitle: '大字高亮 + 清晰配色，专为视频号中老年与家庭健康受众打造。',
  },
  {
    id: 'finance',
    name: '财经研报',
    tagline: '宏观洞察 · 研报拆解 · 资产配置',
    heroSubtitle: '丢进研报 PDF 或观点笔记，自动生成带数据卡片与金句高亮的专业短视频。',
  },
  {
    id: 'knowledge',
    name: '泛知识IP',
    tagline: '商业思维 · 职场成长 · 个人品牌',
    heroSubtitle: '结合你的专属定位卡与 IP 照片，低成本日更高质量个人 IP 口播内容。',
  },
];

export const VIDEO_STYLES: VideoStyleConfig[] = [
  {
    id: 'keyword_poster',
    name: '重点词大字报',
    tierLabel: '基础',
    creditsPerMinute: 10,
    minCreditsPerTask: 5,
    description: '高对比重点词变色高亮 + 节奏感动态字幕 + 极简图形点缀',
    suitableFor: '适合教育干货、知识口播、大健康提醒',
    accentGradient: ['#F97316', '#EA580C'],
    recommended: true,
  },
  {
    id: 'structured_ppt',
    name: '结构化卡片 PPT',
    tierLabel: '基础',
    creditsPerMinute: 10,
    minCreditsPerTask: 5,
    description: '高质感数据指标卡、双栏对比、要点递进卡片与安全区居中字幕',
    suitableFor: '适合财经研报、政策拆解、课程讲解',
    accentGradient: ['#1668FF', '#1D4ED8'],
  },
  {
    id: 'cinema_montage',
    name: '暗调实拍氛围混剪',
    tierLabel: '进阶',
    creditsPerMinute: 15,
    minCreditsPerTask: 8,
    description: '高清无版权电影感实拍混剪 + 无边框浮动数据大字 + 防遮挡字幕',
    suitableFor: '适合高级感财经宏观、商业洞察、情绪叙事',
    accentGradient: ['#1E293B', '#B45309'],
    recommended: true,
  },
  {
    id: 'ip_photo_talk',
    name: 'IP 照片口播模板',
    tierLabel: '进阶',
    creditsPerMinute: 15,
    minCreditsPerTask: 8,
    requiresIpPhotos: true,
    description: '上传个人/讲师/门店照片，自动缓动运镜 + 重点大字 + 专业字幕',
    suitableFor: '适合老师、顾问、老板打造高信任个人 IP',
    accentGradient: ['#7C3AED', '#4F46E5'],
  },
];

export const SYSTEM_VOICES: VoiceConfig[] = [
  { id: 'zh_female_warm', name: '亲和知性女声', gender: 'female', sceneTag: '教育 / 大健康推荐', sampleText: '家长们注意了，今年升学政策有三个关键变化。' },
  { id: 'zh_male_finance', name: '沉稳财经男声', gender: 'male', sceneTag: '财经 / 研报推荐', sampleText: '看懂今天这组核心数据，你就能避开九成的盲目跟风。' },
  { id: 'zh_female_clear', name: '干练讲解女声', gender: 'female', sceneTag: '知识科普 / 课程', sampleText: '只花一分钟，帮你把最容易踩坑的三个误区一次讲透。' },
  { id: 'zh_male_story', name: '温和叙事男声', gender: 'male', sceneTag: '实拍混剪 / 观点', sampleText: '很多人以为决定结果的只是努力，其实真正拉开差距的是选择。' },
];

export const PRICING_SKUS: PricingSku[] = [
  {
    id: 'entry_39',
    title: '首单尝鲜包',
    badge: '抢客特惠 · 限购1次',
    amountFen: 3900,
    originalAmountFen: 7900,
    creditsGrant: 250,
    voiceSlotsGrant: 0,
    grantTier: 'entry',
    grantIpQuota: 10,
    grantPersonaQuota: 2,
    oncePerUser: true,
    highlights: [
      '250 积分 · 解锁全部 4 套高质感风格',
      '可上传 1 套 IP 照片（最多 10 张）',
      '可保存 2 张账号定位卡',
      '按实长结算，多退少不补，失败自动退回',
    ],
    estimatedMinutesNote: '约做 25 分钟基础视频 / 16 分钟实拍混剪或 IP 口播',
  },
  {
    id: 'starter_99',
    title: '体验包',
    badge: '高性价比 · 7天补差升级',
    amountFen: 9900,
    creditsGrant: 700,
    voiceSlotsGrant: 0,
    grantTier: 'starter',
    grantIpQuota: 20,
    grantPersonaQuota: 2,
    highlights: [
      '700 积分 · 解锁所有视频风格',
      '可上传 1 套 IP 照片（最多 20 张）',
      '支持开具正规电子发票',
      '7 天内可补差升级高频创作包',
    ],
    estimatedMinutesNote: '约做 70 分钟基础视频 / 46 分钟实拍混剪或 IP 口播',
  },
  {
    id: 'pro_599',
    title: '高频创作包',
    badge: '送永久克隆音色',
    amountFen: 59900,
    creditsGrant: 5000,
    voiceSlotsGrant: 1,
    grantTier: 'pro',
    grantIpQuota: 60,
    grantPersonaQuota: 5,
    highlights: [
      '5,000 积分 · 日更创作者主力套餐',
      '赠送 1 个永久专属克隆音色（价值 ¥199）',
      '可保存 5 张定位卡 + VIP 优先渲染队列',
      '支持开具正规电子发票',
    ],
    estimatedMinutesNote: '约做 8 小时 20 分钟基础视频 / 5 小时 30 分钟进阶视频',
  },
  {
    id: 'team_2999',
    title: '团队协作版',
    badge: '企业矩阵首选',
    amountFen: 299900,
    creditsGrant: 30000,
    voiceSlotsGrant: 2,
    grantTier: 'team',
    grantIpQuota: 200,
    grantPersonaQuota: 20,
    highlights: [
      '30,000 积分 · 支持多账号矩阵高频出片',
      '赠送 2 个永久克隆音色（老板复刻后可共享给团队）',
      '最高优先级渲染通道 + 1v1 模板配置支持',
      '支持对公转账与正规电子发票',
    ],
    estimatedMinutesNote: '约做 50 小时基础视频 / 33 小时进阶视频',
  },
  {
    id: 'voice_clone_199',
    title: '专属声音包',
    badge: '永久使用',
    amountFen: 19900,
    originalAmountFen: 29900,
    creditsGrant: 0,
    voiceSlotsGrant: 1,
    grantTier: '',
    grantIpQuota: 0,
    grantPersonaQuota: 0,
    highlights: [
      '1 个永久专属声音槽位（含首次复刻 + 10 次重新复刻）',
      '所有套餐账号均可单独加购多个声音槽位',
      '使用专属声音出片时仍按所选风格正常扣积分',
    ],
    estimatedMinutesNote: '购买后立即解锁声音克隆槽位',
  },
];

export const INITIAL_RESOURCES: ResourceCopyItem[] = [
  {
    id: 'edu-copy-01',
    trackId: 'edu',
    category: 'copywriting',
    title: '初中家长最容易踩的 3 个陪读误区',
    tag: '家庭教育 · 高赞口播',
    summary: '痛点直击型，适合初中/小学教育博主改写城市与身份后直接出片',
    content:
      '很多家长每天晚上陪孩子写作业到十一点，结果成绩不升反降。其实你只要避开这三个陪读误区，孩子学习效率至少翻一倍。第一，不要在孩子做错题的那一秒立刻打断纠错，等他整页写完再统一复盘，专注力才不会被切碎；第二，把“你今天作业写完没”换成“你今天准备先搞定哪一科”，把主动权还给孩子；第三，每周只盯一个薄弱点，不要一上来就全科加题。点赞收藏，今晚回家直接照着试。',
  },
  {
    id: 'edu-topic-01',
    trackId: 'edu',
    category: 'topic',
    title: '开学季/期末前 30 天提分清单（带学习资料钩子）',
    tag: '今日热选',
    summary: '结合本省升学节奏切入，评论区引导领取规划表，转化率极高',
    content:
      '距离期末只剩三十天，真正能帮孩子稳住排名的，从来不是熬夜刷套卷，而是把近三年高频错题按模块重新过一遍。我整理了一份三十天逆袭复习节奏表，重点看这三个时间节点……',
  },
  {
    id: 'edu-hook-01',
    trackId: 'edu',
    category: 'hook',
    title: '反常识点名式开头（前 3 秒拉满停留）',
    tag: '爆款开头 · 10大结构',
    summary: '句式：家有[学段]孩子的，千万别再做[常见错误动作]了，否则[后果]。',
    content: '家有初二孩子的家长，千万别再一味催着孩子刷偏题难题了，这学期真正拉开差距的其实是基础题的零失误率。',
  },
  {
    id: 'health-copy-01',
    trackId: 'health',
    category: 'copywriting',
    title: '晚上总在凌晨 3 点醒？先把这 3 件小事调顺',
    tag: '睡眠调理 · 视频号爆款',
    summary: '适合大健康与养生号，字句简短清晰，配合大字报完播极佳',
    content:
      '如果你最近总是在凌晨两点到四点莫名其妙醒来，翻来覆去再也睡不着，先别急着乱买补品，把下面三件小事坚持七天。第一，晚饭尽量在睡前三小时吃完，减少夜间肠胃负担；第二，睡前四十分钟把手机放到卧室外面，避免蓝光反复刺激神经；第三，起床后晒十分钟自然光，帮身体的生物钟重新校准。转发给家里睡眠浅的亲人，今晚就开始调整。',
  },
  {
    id: 'finance-copy-01',
    trackId: 'finance',
    category: 'copywriting',
    title: '研报拆解：黄金创高后，普通人最该盯紧哪两个指标？',
    tag: '宏观研报 · 观点拆解',
    summary: '适合搭配「结构化卡片 PPT」或「暗调实拍混剪」出片',
    content:
      '最近大家都在问，黄金涨到这个位置还能不能看？拆完最新几份顶级投行研报，你会发现真正决定中期节奏的不是每天的新闻情绪，而是两个硬指标：第一是美国实际利率的拐点预期，第二是全球央行季度净购金的持续力度。只要这两条底线没有同时逆转，短期急跌往往只是波动洗盘，而不是趋势终结。看懂底层逻辑，比追着涨跌跑重要得多。',
  },
  {
    id: 'knowledge-copy-01',
    trackId: 'knowledge',
    category: 'copywriting',
    title: '为什么越努力拍视频，反而越难变现？',
    tag: '个人 IP · 商业认知',
    summary: '适合商业/知识博主配合「IP 照片口播模板」打造信任感',
    content:
      '很多做个人 IP 的朋友跟我抱怨，自己天天追热点拍视频，播放量看着不错，却一个精准客户都没加上。原因特别简单：流量型内容吸引的是看热闹的人，而能让你变现的，是帮目标客户解决具体问题的信任型内容。先把你的服务对象、核心痛点和交付结果写成固定定位卡，围绕真实问题持续讲透，哪怕一条视频只有两千播放，一样能稳定出单。',
  },
];

export function getStyleById(styleId: string): VideoStyleConfig | undefined {
  return VIDEO_STYLES.find((s) => s.id === styleId);
}

export function getSkuById(skuId: string): PricingSku | undefined {
  return PRICING_SKUS.find((s) => s.id === skuId);
}
