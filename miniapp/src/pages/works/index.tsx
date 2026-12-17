import { useState } from 'react';
import { Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { api, getStoredToken } from '../../services/api';
import type { RenderTask } from '../../types/domain';

export default function WorksPage() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getStoredToken()));
  const [tasks, setTasks] = useState<RenderTask[]>([]);

  const loadTasks = () => {
    const hasToken = Boolean(getStoredToken());
    setLoggedIn(hasToken);
    if (!hasToken) return;
    api
      .listTasks('all')
      .then((res) => setTasks(res.items))
      .catch(() => {});
  };

  useDidShow(() => {
    loadTasks();
  });

  const handleLogin = async () => {
    try {
      await api.loginWithWechat();
      loadTasks();
    } catch (err) {
      Taro.showToast({ title: (err as Error).message, icon: 'none' });
    }
  };

  if (!loggedIn) {
    return (
      <View className='page-container'>
        <View className='card' style={{ textAlign: 'center', padding: '60rpx 36rpx' }}>
          <Text style={{ fontSize: '36rpx', fontWeight: 700, display: 'block', marginBottom: '16rpx' }}>
            登录后查看生成记录
          </Text>
          <Text style={{ color: '#6B7280', fontSize: '26rpx', display: 'block', marginBottom: '36rpx' }}>
            这里会展示你的生成进度、实长结算明细、成片预览和保存相册入口。
          </Text>
          <View className='btn-primary' onClick={handleLogin}>
            <Text>微信一键登录 / 注册</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className='page-container'>
      {tasks.length === 0 ? (
        <View className='card' style={{ textAlign: 'center', padding: '56rpx 32rpx' }}>
          <Text style={{ color: '#6B7280', display: 'block', marginBottom: '24rpx' }}>
            还没有生成记录，快去生成你的第一条高清短视频吧
          </Text>
          <View className='btn-primary' onClick={() => Taro.switchTab({ url: '/pages/create/index' })}>
            <Text>去创作</Text>
          </View>
        </View>
      ) : (
        tasks.map((task) => (
          <View
            key={task.id}
            className='card'
            onClick={() => Taro.navigateTo({ url: `/pages/works-detail/index?id=${task.id}` })}
          >
            <Text style={{ fontSize: '30rpx', fontWeight: 700, display: 'block' }}>{task.title}</Text>
            <Text style={{ color: '#6B7280', fontSize: '24rpx', display: 'block', margin: '8rpx 0' }}>
              {task.style_id} · {task.aspect_ratio} · 进度 {task.progress}%（{task.stage_label}）
            </Text>
            <Text style={{ color: '#1668FF', fontSize: '24rpx' }}>
              {task.status === 'completed'
                ? `已完成 · 实扣 ${task.actual_credits} 积分${task.refunded_credits > 0 ? `（已自动退回 ${task.refunded_credits} 分）` : ''}`
                : task.status === 'failed'
                  ? `生成失败 · 预扣 ${task.frozen_credits} 积分已全额退回`
                  : `预扣 ${task.frozen_credits} 积分 · 渲染中`}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}
