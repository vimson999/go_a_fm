import { useEffect, useState } from 'react';
import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { api, getStoredToken } from '../../services/api';
import type { PricingSku, SeedBatchSummary } from '../../types/domain';
import './index.scss';

const FALLBACK_SKUS: PricingSku[] = [
  {
    id: 'entry_39',
    title: '首单尝鲜包',
    badge: '首单限购1次',
    amountFen: 3900,
    originalAmountFen: 7900,
    creditsGrant: 250,
    voiceSlotsGrant: 0,
    grantTier: 'entry',
    grantIpQuota: 10,
    grantPersonaQuota: 2,
    oncePerUser: true,
    highlights: [
      '约 25 分钟基础视频 / 16 分钟实拍混剪',
      '可传 1 套 IP 照片（10张）+ 2 张定位卡',
    ],
    estimatedMinutesNote: '250 积分 · 解锁全部 4 套风格',
  },
  {
    id: 'starter_99',
    title: '体验包',
    badge: '7天补差升级',
    amountFen: 9900,
    creditsGrant: 700,
    voiceSlotsGrant: 0,
    grantTier: 'starter',
    grantIpQuota: 20,
    grantPersonaQuota: 2,
    highlights: ['700 积分 · 约 70 分钟基础视频 · 支持开电子发票'],
    estimatedMinutesNote: '700 积分 · 解锁所有风格',
  },
  {
    id: 'pro_599',
    title: '高频创作包',
    badge: '赠永久克隆音色',
    amountFen: 59900,
    creditsGrant: 5000,
    voiceSlotsGrant: 1,
    grantTier: 'pro',
    grantIpQuota: 60,
    grantPersonaQuota: 5,
    highlights: ['5,000 积分 · VIP 优先渲染队列 · 5 张定位卡'],
    estimatedMinutesNote: '赠送 1 个永久克隆音色',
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
    highlights: ['30,000 积分 · 赠 2 个团队共享克隆音色 · 最高渲染优先级'],
    estimatedMinutesNote: '支持对公与电子发票',
  },
  {
    id: 'voice_clone_199',
    title: '专属声音克隆',
    badge: '永久使用',
    amountFen: 19900,
    originalAmountFen: 29900,
    creditsGrant: 0,
    voiceSlotsGrant: 1,
    grantTier: '',
    grantIpQuota: 0,
    grantPersonaQuota: 0,
    highlights: ['永久使用 · 首次复刻 + 10 次重刻 · 支持团队共享'],
    estimatedMinutesNote: '1 个永久专属声音槽位',
  },
];

export default function PricingPage() {
  const [skus, setSkus] = useState<PricingSku[]>(FALLBACK_SKUS);
  const [seedBatch, setSeedBatch] = useState<SeedBatchSummary | null>(null);
  const [buyingId, setBuyingId] = useState('');

  useEffect(() => {
    api
      .getBootstrap('edu')
      .then((res) => {
        if (res.pricingSkus?.length) setSkus(res.pricingSkus);
        setSeedBatch(res.seedBatch);
      })
      .catch(() => {});
  }, []);

  const handleBuy = async (sku: PricingSku) => {
    if (buyingId) return;
    if (!getStoredToken()) {
      try {
        await api.loginWithWechat();
      } catch (err) {
        Taro.showToast({ title: (err as Error).message, icon: 'none' });
        return;
      }
    }
    setBuyingId(sku.id);
    try {
      await api.purchaseWithVirtualPayment(sku.id);
      Taro.showToast({ title: '支付成功，权益已到账', icon: 'success' });
    } catch (err) {
      Taro.showToast({ title: (err as Error).message, icon: 'none' });
    } finally {
      setBuyingId('');
    }
  };

  return (
    <View className='page-shell--sub'>
      {/* Editorial Header */}
      <View className='pricing-head'>
        <Text className='eyebrow'>CREDITS &amp; PLANS</Text>
        <Text className='pricing-head__title'>按实长结算，透明无套路</Text>
        <Text className='pricing-head__sub'>
          生成前预估，成片按真实秒数扣费，多退少不补，失败全额退回。
        </Text>
      </View>

      {/* Limited 20 Seed Codes Editorial Banner (Deep Obsidian) */}
      <View
        className='ed-card ed-card--obsidian seed-banner'
        onClick={() => Taro.navigateTo({ url: '/pages/redeem/index' })}
      >
        <View className='seed-banner__left'>
          <View className='seed-banner__pill tabular'>
            <Text>
              首批限量 {seedBatch?.maxCodes ?? 20} 席 · 剩 {seedBatch?.remainingCount ?? 20} 席
            </Text>
          </View>
          <Text className='seed-banner__title'>
            持有体验兑换码？免费领 {seedBatch?.creditsPerCode ?? 300} 积分
          </Text>
        </View>
        <View className='seed-banner__btn'>
          <Text>去兑换 →</Text>
        </View>
      </View>

      {/* All 5 Pricing SKUs with Direct WeChat Virtual Payment */}
      {skus.map((sku) => {
        const isEntry = sku.id === 'entry_39';
        const isPro = sku.id === 'pro_599';
        const priceYuan = (sku.amountFen / 100).toFixed(0);
        const origYuan = sku.originalAmountFen ? (sku.originalAmountFen / 100).toFixed(0) : '';

        return (
          <View
            key={sku.id}
            className={`ed-card ed-card--lg ${isEntry ? 'ed-card--featured' : ''} ${isPro ? 'ed-card--low' : ''}`}
          >
            {isEntry && sku.badge ? (
              <View className='badge-vermilion' style={{ marginBottom: '18rpx' }}>
                <Text>{sku.badge}</Text>
              </View>
            ) : null}

            <View className='sku-top'>
              <View className='sku-top__left'>
                <View className='sku-title-row'>
                  <Text className='sku-title'>{sku.title}</Text>
                  {!isEntry && sku.badge ? (
                    <View className={isPro ? 'badge-pine' : 'badge-muted'}>
                      <Text>{sku.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text className={`sku-sub tabular ${isEntry ? 'sku-sub--pine' : ''}`}>
                  {sku.creditsGrant > 0
                    ? `${sku.creditsGrant.toLocaleString()} 积分 · ${sku.estimatedMinutesNote}`
                    : sku.estimatedMinutesNote}
                </Text>
              </View>

              <View className='sku-price-box'>
                <Text className={`serif-num sku-price ${isEntry ? 'sku-price--vermilion' : ''}`}>
                  ¥{priceYuan}
                </Text>
                {origYuan ? <Text className='sku-orig tabular'>¥{origYuan}</Text> : null}
              </View>
            </View>

            <View className='sku-checks'>
              {sku.highlights.map((line, i) => (
                <View key={i} className='sku-check-row'>
                  <Text className='sku-check-icon'>✓</Text>
                  <Text className='sku-check-txt tabular'>{line}</Text>
                </View>
              ))}
            </View>

            <View
              className={isEntry ? 'btn-obsidian' : isPro ? 'btn-pine' : 'btn-outline'}
              onClick={() => handleBuy(sku)}
            >
              <Text>
                {buyingId === sku.id
                  ? '拉起微信支付中...'
                  : `微信支付 ¥${priceYuan} ${isEntry ? '立即开通' : '购买'}`}
              </Text>
            </View>
          </View>
        );
      })}

      {/* Clean Tabular Rate Card */}
      <View className='ed-card ed-card--lg'>
        <Text className='rate-title'>积分消耗标准</Text>
        <View className='rate-row'>
          <Text className='rate-row__name'>基础风格（大字报 / 结构化PPT）</Text>
          <Text className='rate-row__val tabular'>10 积分 / 分钟</Text>
        </View>
        <View className='rate-row'>
          <Text className='rate-row__name'>进阶风格（实拍混剪 / IP口播）</Text>
          <Text className='rate-row__val tabular'>15 积分 / 分钟</Text>
        </View>
        <View className='rate-row rate-row--last'>
          <Text className='rate-row__name'>高阶定制（粒子快评 / 敬请期待）</Text>
          <Text className='rate-row__val rate-row__val--muted tabular'>25 积分 / 分钟</Text>
        </View>
      </View>

      {/* Calm Compliance Footnote */}
      <View className='compliance-box'>
        <Text>
          积分充值到账后不支持退款（重复扣款或平台故障除外）；小程序内统一使用微信官方“小程序虚拟支付”，数字权益不可提现或转让，支持开具正规电子发票。
        </Text>
      </View>
    </View>
  );
}
