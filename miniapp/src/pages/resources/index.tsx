import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { api } from '../../services/api';
import { draftStore } from '../../store/draftStore';
import { tabStore } from '../../store/tabStore';
import type { ResourceCopyItem, TrackId } from '../../types/domain';
import './index.scss';

const TRACK_TABS: Array<{ id: TrackId; name: string }> = [
  { id: 'edu', name: '教育号' },
  { id: 'health', name: '大健康' },
  { id: 'finance', name: '财经研报' },
  { id: 'knowledge', name: '泛知识IP' },
];

const CATEGORY_TABS = [
  { id: '', name: '全部' },
  { id: 'copywriting', name: '行业文案库' },
  { id: 'hook', name: '100个爆款开头' },
  { id: 'topic', name: '今日秒选题' },
];

const DAILY_PICKS: Record<TrackId, Array<{ num: string; title: string; seed: string }>> = {
  edu: [
    {
      num: '01',
      title: '初二下学期分流关键期，家长别做错这3步',
      seed: '初二下学期是初中分水岭，家长不要盲目加难题，先抓基础计算零失误、每周复盘高频错题、给孩子留出自主规划时间。',
    },
    {
      num: '02',
      title: '为什么越催孩子写作业，他越拖到十一点？',
      seed: '很多家长每晚催促孩子写作业，反而让孩子失去自主节奏。把监督者换成复盘搭档，让孩子自己定顺序，效率立刻提升。',
    },
  ],
  health: [
    {
      num: '01',
      title: '凌晨 3 点总醒睡不着？先调顺这 3 个作息细节',
      seed: '经常凌晨两三点醒来，先别乱买补品：晚饭提前三小时、睡前四十分钟远离蓝光、晨起晒十分钟自然光校准节律。',
    },
    {
      num: '02',
      title: '换季总觉得没精神，饭桌上少碰这 2 类食物',
      seed: '换季困倦乏力往往和脾胃负担过重有关，减少高糖精制碳水与深夜生冷饮食，连续七天体感就会明显轻快。',
    },
  ],
  finance: [
    {
      num: '01',
      title: '黄金创高后，投行研报真正盯紧的 2 个硬指标',
      seed: '拆解最新机构研报，黄金中期节奏看美国实际利率拐点与全球央行季度净购金力度，而非单日新闻情绪波动。',
    },
    {
      num: '02',
      title: '红利资产还能拿吗？一分钟看懂股息率与无风险利率差',
      seed: '判断红利策略拥挤度，核心看股息率减去十年期国债收益率的利差水位，而不是单纯看股价涨了多少。',
    },
  ],
  knowledge: [
    {
      num: '01',
      title: '播放两千也能稳定出单：信任型口播的 3 段式结构',
      seed: '流量型内容吸引围观，信任型内容才带来成交。开头直击客户痛点、中段给可验证方法、结尾给明确交付路径。',
    },
    {
      num: '02',
      title: '个人 IP 日更不断档：怎么把一条深度笔记拆成 5 条视频',
      seed: '把一份核心观点拆成反常识结论、案例复盘、避坑清单、数据对比和实操步骤，一次思考稳定产出五条口播。',
    },
  ],
};

export default function ResourcesPage() {
  const [track, setTrack] = useState<TrackId>(draftStore.getState().activeTrack);
  const [category, setCategory] = useState('');
  const [items, setItems] = useState<ResourceCopyItem[]>([]);

  useDidShow(() => {
    tabStore.setIndex(2);
    setTrack(draftStore.getState().activeTrack);
  });

  useEffect(() => {
    api
      .getResources(track, category || undefined)
      .then((res) => setItems(res.items))
      .catch(() => setItems([]));
  }, [track, category]);

  const carryToCreate = (script: string, mode: 'paste' | 'rewrite' = 'paste') => {
    draftStore.setTrack(track);
    draftStore.prepareCreate({ script, mode });
    tabStore.setIndex(1);
    Taro.switchTab({ url: '/pages/create/index' });
  };

  const picks = DAILY_PICKS[track] || DAILY_PICKS.edu;

  return (
    <View className='page-shell'>
      {/* Minimal Editorial Header */}
      <View className='res-header'>
        <View>
          <Text className='eyebrow'>INSPIRATION ARCHIVE</Text>
          <Text className='res-header__title'>灵感库</Text>
        </View>
        <View
          className='res-filter-btn'
          onClick={() => Taro.navigateTo({ url: '/pages/redeem/index' })}
        >
          <Text>领码</Text>
        </View>
      </View>

      {/* Underlined Editorial Track Tabs */}
      <View className='track-tabs'>
        {TRACK_TABS.map((t) => (
          <View
            key={t.id}
            className={`track-tab ${track === t.id ? 'track-tab--active' : ''}`}
            onClick={() => {
              setTrack(t.id);
              draftStore.setTrack(t.id);
            }}
          >
            <Text>{t.name}</Text>
          </View>
        ))}
      </View>

      {/* Featured Daily Briefing Card (Deep Pine Green) */}
      <View className='ed-card ed-card--lg ed-card--pine'>
        <Text className='res-pine-eyebrow'>TODAY&apos;S PICKS · 每日秒选题</Text>
        <Text className='res-pine-headline'>今天拍什么？8 条高完播选题已整理</Text>
        <View className='res-pick-list'>
          {picks.map((p) => (
            <View
              key={p.num}
              className='res-pick-row'
              onClick={() => carryToCreate(p.seed, 'paste')}
            >
              <View className='res-pick-row__left'>
                <Text className='mono-num res-pick-row__num'>{p.num}</Text>
                <Text className='res-pick-row__txt'>{p.title}</Text>
              </View>
              <Text className='res-pick-row__arrow'>→</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Category Pill Filter Row */}
      <ScrollView scrollX enhanced showScrollbar={false} className='res-cat-scroll'>
        <View className='res-cat-row'>
          {CATEGORY_TABS.map((c) => (
            <View
              key={c.id || 'all'}
              className={`res-cat-pill ${category === c.id ? 'res-cat-pill--active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              <Text>{c.name}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Editorial Script Cards */}
      {items.map((item) => (
        <View key={item.id} className='ed-card ed-card--lg'>
          <View className={item.category === 'hook' ? 'badge-pine' : 'badge-vermilion'}>
            <Text>{item.tag}</Text>
          </View>
          <Text className='res-card__title'>{item.title}</Text>
          <Text className='res-card__excerpt'>{item.summary}</Text>
          <View className='res-card__foot'>
            <Text className='res-card__meta tabular'>
              约 {Math.max(30, Math.ceil(item.content.length / 4.15))} 秒 · 可一键改写
            </Text>
            <View
              className='res-card__cta'
              onClick={() => carryToCreate(item.content, 'paste')}
            >
              <Text>{item.category === 'hook' ? '套用开头 →' : '改写并出片 →'}</Text>
            </View>
          </View>
        </View>
      ))}

      {/* Utility Bento Row */}
      <View className='res-util-row'>
        <View
          className='res-util-tile'
          onClick={() => Taro.showToast({ title: '配置官方视频号 ID 后直达高清样片', icon: 'none' })}
        >
          <Text className='res-util-tile__txt'>官方视频号样片</Text>
          <Text className='res-util-tile__arrow'>↗</Text>
        </View>
        <View
          className='res-util-tile'
          onClick={() => Taro.navigateTo({ url: '/pages/redeem/index' })}
        >
          <Text className='res-util-tile__txt'>企微创作群 · 领码</Text>
          <Text className='res-util-tile__arrow res-util-tile__arrow--pine'>↗</Text>
        </View>
      </View>
    </View>
  );
}
