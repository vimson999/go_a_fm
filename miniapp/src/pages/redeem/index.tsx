import { useState } from 'react';
import { Input, Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { api, getStoredToken } from '../../services/api';
import type { SeedBatchSummary } from '../../types/domain';
import './index.scss';

export default function RedeemPage() {
  const [code, setCode] = useState('');
  const [batch, setBatch] = useState<SeedBatchSummary | null>(null);
  const [history, setHistory] = useState<
    Array<{ code: string; title: string; credits_per_code: number; redeemed_at: string }>
  >([]);
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = () => {
    if (!getStoredToken()) {
      api
        .getBootstrap('edu')
        .then((res) => setBatch(res.seedBatch))
        .catch(() => {});
      return;
    }
    api
      .getRedeemStatus()
      .then((res) => {
        setBatch(res.batch);
        setHistory(res.history);
      })
      .catch(() => {});
  };

  useDidShow(() => {
    loadStatus();
  });

  const handlePaste = async () => {
    try {
      const res = await Taro.getClipboardData();
      if (res.data) setCode(res.data.trim());
    } catch {
      Taro.showToast({ title: '剪贴板为空', icon: 'none' });
    }
  };

  const handleRedeem = async () => {
    if (submitting) return;
    if (!code.trim()) {
      Taro.showToast({ title: '请输入体验兑换码', icon: 'none' });
      return;
    }
    if (!getStoredToken()) {
      try {
        await api.loginWithWechat();
      } catch (err) {
        Taro.showToast({ title: (err as Error).message, icon: 'none' });
        return;
      }
    }
    setSubmitting(true);
    try {
      const res = await api.redeemCode(code);
      setCode('');
      Taro.showToast({ title: `核销成功 +${res.creditsGranted} 积分`, icon: 'success' });
      loadStatus();
    } catch (err) {
      Taro.showToast({ title: (err as Error).message, icon: 'none' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className='page-shell--sub'>
      {/* Editorial Ticket Card */}
      <View className='ticket-card'>
        <View className='ticket-half'>
          <View className='badge-vermilion tabular'>
            <Text>
              首批种子体验 · 限量 {batch?.maxCodes ?? 20} 席（剩 {batch?.remainingCount ?? 20} 席）
            </Text>
          </View>
          <Text className='ticket-title'>
            输入兑换码，立领{' '}
            <Text className='serif-num'>{batch?.creditsPerCode ?? 300}</Text> 积分
          </Text>
          <Text className='ticket-desc'>
            解锁全部 4 套高质感模板与 1 套 IP 照片槽位（每批次每人限领 1 次）
          </Text>
        </View>

        {/* Perforated Hairline Divider */}
        <View className='ticket-perforation' />

        <View className='ticket-half'>
          <View className='ticket-input-box'>
            <Input
              value={code}
              onInput={(e) => setCode(e.detail.value)}
              placeholder='AFM-XXXX-XXXX'
              className='mono-num ticket-input'
            />
            <Text className='ticket-paste' onClick={handlePaste}>
              粘贴
            </Text>
          </View>

          <View className='btn-obsidian' onClick={handleRedeem}>
            <Text>{submitting ? '核销中...' : '立即核销到账'}</Text>
          </View>

          <Text
            className='ticket-helper'
            onClick={() => Taro.showToast({ title: '企微群二维码配置中，敬请期待', icon: 'none' })}
          >
            还没拿到体验码？<Text className='ticket-helper__link'>加企微群咨询领取 →</Text>
          </Text>
        </View>
      </View>

      {/* Redemption History Card */}
      <Text className='redeem-sec-title'>我的核销记录</Text>
      {history.length === 0 ? (
        <View className='ed-card ed-card--low'>
          <Text style={{ color: '#726d64', fontSize: '25rpx' }}>暂无核销记录</Text>
        </View>
      ) : (
        history.map((h) => (
          <View key={h.code} className='ed-card'>
            <View className='redeem-hist-top'>
              <Text className='redeem-hist-title tabular'>
                {h.title} · +{h.credits_per_code} 积分
              </Text>
              <View className='badge-pine'>
                <Text>已到账</Text>
              </View>
            </View>
            <View className='redeem-hist-meta mono-num'>
              <Text>{h.code}</Text>
              <Text>{h.redeemed_at}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
