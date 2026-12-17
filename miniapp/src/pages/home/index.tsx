import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { api } from '../../services/api';
import { draftStore } from '../../store/draftStore';
import { tabStore } from '../../store/tabStore';
import type { BootstrapPayload, StyleId, TrackId } from '../../types/domain';
import './index.scss';

const FALLBACK_TRACKS: Array<{ id: TrackId; name: string; heroSubtitle: string }> = [
  { id: 'edu', name: '教育号', heroSubtitle: '免登录先逛样片 · 注册赠 150 积分 · 视频号安全区防遮挡' },
  { id: 'health', name: '大健康', heroSubtitle: '大字高亮清晰易读 · 专为视频号家庭健康受众优化' },
  { id: 'finance', name: '财经研报', heroSubtitle: '丢进研报或笔记 · 自动生成数据卡片与金句高亮成片' },
  { id: 'knowledge', name: '泛知识IP', heroSubtitle: '结合专属定位卡与 IP 照片 · 低成本日更个人品牌' },
];

export default function HomePage() {
  const [activeTrack, setActiveTrack] = useState<TrackId>(draftStore.getState().activeTrack);
  const [data, setData] = useState<BootstrapPayload | null>(null);

  useDidShow(() => {
    tabStore.setIndex(0);
    setActiveTrack(draftStore.getState().activeTrack);
  });

  useEffect(() => {
    api
      .getBootstrap(activeTrack)
      .then((res) => setData(res))
      .catch(() => {});
  }, [activeTrack]);

  const selectTrack = (trackId: TrackId) => {
    setActiveTrack(trackId);
    draftStore.setTrack(trackId);
  };

  const goCreate = (mode: 'paste' | 'rewrite' = 'paste', styleId?: StyleId) => {
    draftStore.prepareCreate({ mode, styleId });
    tabStore.setIndex(1);
    Taro.switchTab({ url: '/pages/create/index' });
  };

  const goResources = () => {
    tabStore.setIndex(2);
    Taro.switchTab({ url: '/pages/resources/index' });
  };

  const tracks = data?.tracks || FALLBACK_TRACKS;
  const remainingSeeds = data?.seedBatch?.remainingCount ?? 20;
  const seedCredits = data?.seedBatch?.creditsPerCode ?? 300;
  const bonusCredits = data?.newUserBonusCredits ?? 150;

  return (
    <View className='page-shell'>
      {/* Minimalist Editorial Header */}
      <View className='home-header'>
        <View className='home-header__left'>
          <Text className='eyebrow'>AUTO FILM STUDIO</Text>
          <Text className='home-header__title'>片场</Text>
        </View>
        <View
          className='badge-vermilion tabular'
          onClick={() => Taro.navigateTo({ url: '/pages/redeem/index' })}
        >
          <Text>限量{remainingSeeds}码 · 领{seedCredits}分</Text>
        </View>
      </View>

      {/* Underlined Editorial Track Selector */}
      <View className='track-tabs'>
        {tracks.map((t) => (
          <View
            key={t.id}
            className={`track-tab ${activeTrack === t.id ? 'track-tab--active' : ''}`}
            onClick={() => selectTrack(t.id)}
          >
            <Text>{t.name}</Text>
          </View>
        ))}
      </View>

      {/* Hero Quick-Start Bento Card */}
      <View className='ed-card ed-card--lg home-hero'>
        <Text className='eyebrow eyebrow--pine tabular'>01 · 粘贴文案 / 导入PDF · 1分钟出片</Text>
        <Text className='home-hero__headline'>把你的专业观点，变成体面的高清短视频</Text>

        <View className='home-hero__input-box' onClick={() => goCreate('paste')}>
          <Text className='home-hero__placeholder'>粘贴口播文案，或丢进文章/研报/政策图...</Text>
          <View className='home-hero__cta'>
            <Text>去创作 →</Text>
          </View>
        </View>

        <Text className='home-hero__meta tabular'>
          免登录先逛样片 · 注册赠 {bonusCredits} 积分 · 视频号安全区防遮挡
        </Text>
      </View>

      {/* Asymmetric Bento Grid */}
      <View className='home-bento'>
        <View className='home-bento__pine' onClick={() => goCreate('rewrite')}>
          <View className='home-bento__pine-top'>
            <Text className='home-bento__pine-icon'>▤</Text>
            <Text className='home-bento__pine-arrow'>↗</Text>
          </View>
          <View>
            <Text className='home-bento__pine-title'>AI 智能洗稿</Text>
            <Text className='home-bento__pine-desc'>文章/PDF/拍照一键转爆款口播稿</Text>
          </View>
        </View>

        <View className='home-bento__right'>
          <View className='home-bento__mini' onClick={goResources}>
            <View className='home-bento__mini-top'>
              <Text className='home-bento__mini-title'>今日高潜选题</Text>
              <View className='home-bento__dot' />
            </View>
            <Text className='home-bento__mini-accent tabular'>8条更新</Text>
          </View>

          <View
            className='home-bento__mini'
            onClick={() => Taro.navigateTo({ url: '/pages/pricing/index' })}
          >
            <Text className='home-bento__mini-title'>首单尝鲜包</Text>
            <View className='home-bento__price-row'>
              <Text className='home-bento__price serif-num'>¥39</Text>
              <Text className='home-bento__price-sub tabular'>250积分</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Horizontal 9:16 Showcase Gallery */}
      <View className='home-gallery-head'>
        <Text className='home-gallery-head__title'>成片质感画廊 · 点选做同款</Text>
        <Text className='eyebrow'>9:16 REELS</Text>
      </View>

      <ScrollView scrollX enhanced showScrollbar={false} className='home-gallery-scroll'>
        <View className='home-gallery-row'>
          {/* Card 1: Warm Dark Paper + Bold Typography */}
          <View
            className='reel-card reel-card--obsidian'
            onClick={() => goCreate('paste', 'keyword_poster')}
          >
            <View className='reel-card__tag reel-card__tag--dark tabular'>
              <Text>基础 · 10分/分</Text>
            </View>
            <View className='reel-card__center'>
              <Text className='reel-card__eyebrow'>KEYPOINT TYPE</Text>
              <Text className='reel-card__big-quote'>普通家庭别再盲目刷难题</Text>
            </View>
            <View className='reel-card__foot reel-card__foot--dark'>
              <Text className='reel-card__name reel-card__name--light'>重点词大字报</Text>
            </View>
          </View>

          {/* Card 2: Clean Financial Data Card */}
          <View
            className='reel-card reel-card--paper'
            onClick={() => goCreate('paste', 'structured_ppt')}
          >
            <View className='reel-card__tag reel-card__tag--pine tabular'>
              <Text>基础 · 10分/分</Text>
            </View>
            <View className='reel-card__metric-box'>
              <Text className='eyebrow eyebrow--pine'>Q4 REPORT</Text>
              <Text className='reel-card__metric serif-num'>+18.4%</Text>
              <View className='reel-card__bar'>
                <View className='reel-card__bar-fill' />
              </View>
            </View>
            <View className='reel-card__foot'>
              <Text className='reel-card__name'>结构化卡片 PPT</Text>
            </View>
          </View>

          {/* Card 3: Cinematic Moody Real-Footage */}
          <View
            className='reel-card reel-card--cinema'
            onClick={() => goCreate('paste', 'cinema_montage')}
          >
            <View className='reel-card__tag reel-card__tag--dark tabular'>
              <Text>进阶 · 15分/分</Text>
            </View>
            <View className='reel-card__center'>
              <Text className='reel-card__eyebrow reel-card__eyebrow--amber'>CINEMA 24FPS</Text>
              <Text className='reel-card__cinema-sub'>暗调实拍氛围</Text>
              <Text className='reel-card__cinema-cap'>居中安全区字幕</Text>
            </View>
            <View className='reel-card__foot reel-card__foot--dark'>
              <Text className='reel-card__name reel-card__name--light'>暗调实拍混剪</Text>
            </View>
          </View>

          {/* Card 4: Minimalist Creator Portrait */}
          <View
            className='reel-card reel-card--ip'
            onClick={() => goCreate('paste', 'ip_photo_talk')}
          >
            <View className='reel-card__tag reel-card__tag--dark tabular'>
              <Text>进阶 · 15分/分</Text>
            </View>
            <View className='reel-card__center'>
              <View className='reel-card__avatar-ring'>
                <Text className='reel-card__avatar-txt'>IP</Text>
              </View>
              <Text className='reel-card__cinema-cap'>个人形象自动运镜</Text>
            </View>
            <View className='reel-card__foot reel-card__foot--dark'>
              <Text className='reel-card__name reel-card__name--light'>IP 照片口播</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Ultra-clean Editorial Footer Strip */}
      <View className='compliance-box'>
        <Text>
          {data?.complianceNotice ||
            'AI 辅助生成说明：本工具使用生成式 AI 辅助制作，成片含“AI辅助生成”合规标识，发布前请核对内容并遵守相关法律法规。'}
        </Text>
      </View>
      <Text className='icp-text mono-num'>小程序备案号 · 待正式主体配置</Text>
    </View>
  );
}
