import { useEffect, useState } from 'react';
import { Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { api, getStoredToken } from '../../services/api';
import { tabStore } from '../../store/tabStore';
import type { RenderTask, UserProfile } from '../../types/domain';
import './index.scss';

const TIER_LABELS: Record<string, string> = {
  free: '免费体验',
  entry: '体验会员',
  starter: '创作会员',
  pro: '高频创作者',
  team: '团队协作版',
};

const STYLE_LABELS: Record<string, string> = {
  keyword_poster: '重点词大字报',
  structured_ppt: '结构化卡片 PPT',
  cinema_montage: '暗调实拍混剪',
  ip_photo_talk: 'IP 照片口播',
};

function formatDuration(sec: number | null): string {
  if (!sec) return '00:00';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<RenderTask[]>([]);
  const [filter, setFilter] = useState<'all' | 'processing' | 'completed'>('all');

  const loadAll = (statusFilter = filter) => {
    if (!getStoredToken()) {
      setUser(null);
      setTasks([]);
      return;
    }
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
    api
      .listTasks(statusFilter)
      .then((res) => setTasks(res.items))
      .catch(() => setTasks([]));
  };

  useDidShow(() => {
    tabStore.setIndex(3);
    loadAll(filter);
  });

  useEffect(() => {
    if (getStoredToken()) {
      loadAll(filter);
    }
  }, [filter]);

  // Auto-refresh while any task is rendering
  useEffect(() => {
    const hasActive = tasks.some(
      (t) => t.status === 'queued' || t.status === 'scripting' || t.status === 'rendering',
    );
    if (!hasActive) return;
    const timer = setInterval(() => loadAll(filter), 5000);
    return () => clearInterval(timer);
  }, [tasks, filter]);

  const handleLogin = async () => {
    try {
      const res = await api.loginWithWechat();
      setUser(res.user);
      if (res.isNewUser) {
        Taro.showToast({ title: `欢迎！已赠 ${res.user.credits_balance} 积分`, icon: 'none' });
      }
      loadAll(filter);
    } catch (err) {
      Taro.showToast({ title: (err as Error).message, icon: 'none' });
    }
  };

  const handleCopyTitle = (task: RenderTask) => {
    let text = task.title;
    try {
      const arr = JSON.parse(task.publish_titles_json || '[]') as string[];
      if (arr.length > 0) text = arr[0];
    } catch {
      // fallback to task.title
    }
    Taro.setClipboardData({ data: text });
  };

  const handleQuickSave = async (task: RenderTask) => {
    if (!task.video_url) return;
    try {
      Taro.showLoading({ title: '保存中...' });
      const dl = await Taro.downloadFile({ url: task.video_url });
      await Taro.saveVideoToPhotosAlbum({ filePath: dl.tempFilePath });
      Taro.hideLoading();
      Taro.showToast({ title: '已存入手机相册', icon: 'success' });
    } catch (err) {
      Taro.hideLoading();
      Taro.showToast({ title: (err as Error).message || '保存失败', icon: 'none' });
    }
  };

  const renderingCount = tasks.filter(
    (t) => t.status === 'queued' || t.status === 'scripting' || t.status === 'rendering',
  ).length;

  return (
    <View className='page-shell'>
      {/* Creator Identity & Balance Card */}
      {!user ? (
        <View className='ed-card ed-card--lg profile-guest'>
          <Text className='eyebrow'>CREATOR STUDIO</Text>
          <Text className='profile-guest__title'>当前为游客状态</Text>
          <Text className='profile-guest__desc'>
            无需登录即可浏览片场与灵感库。登录后立即领取 150 新人体验积分，并同步你的渲染队列与高清成片。
          </Text>
          <View className='btn-obsidian' onClick={handleLogin}>
            <Text>微信一键登录 / 领 150 积分</Text>
          </View>
        </View>
      ) : (
        <>
          <View className='ed-card'>
            <View className='profile-top'>
              <View className='profile-user'>
                <View className='profile-avatar'>
                  <Text className='profile-avatar__txt'>{user.nickname.slice(0, 1)}</Text>
                </View>
                <View>
                  <Text className='profile-name'>{user.nickname}</Text>
                  <Text
                    className='mono-num profile-id'
                    onClick={() => Taro.setClipboardData({ data: String(user.id) })}
                  >
                    ID {user.id}
                  </Text>
                </View>
              </View>
              <View className='badge-pine'>
                <Text>{TIER_LABELS[user.tier] || user.tier}</Text>
              </View>
            </View>

            <View className='profile-balance'>
              <View>
                <Text className='serif-num profile-balance__num'>{user.credits_balance}</Text>
                <Text className='profile-balance__label'>可用积分</Text>
              </View>
              <View className='profile-balance__btns'>
                <View
                  className='profile-pill-black'
                  onClick={() => Taro.navigateTo({ url: '/pages/pricing/index' })}
                >
                  <Text>充值套餐</Text>
                </View>
                <View
                  className='profile-pill-outline'
                  onClick={() => Taro.navigateTo({ url: '/pages/redeem/index' })}
                >
                  <Text>输兑换码</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Creator Assets 3-Column Strip */}
          <View className='assets-grid'>
            <View className='asset-tile'>
              <Text className='asset-tile__label'>定位卡</Text>
              <Text className='asset-tile__val tabular'>1/{user.persona_quota}</Text>
            </View>
            <View className='asset-tile'>
              <Text className='asset-tile__label'>IP 照片</Text>
              <Text className='asset-tile__val tabular'>{user.ip_photo_quota}张上限</Text>
            </View>
            <View
              className='asset-tile'
              onClick={() => Taro.navigateTo({ url: '/pages/pricing/index' })}
            >
              <Text className='asset-tile__label'>声音克隆</Text>
              <Text
                className={`asset-tile__val ${user.voice_clone_slots === 0 ? 'asset-tile__val--muted' : ''}`}
              >
                {user.voice_clone_slots > 0 ? `${user.voice_clone_slots}个槽位` : '未开通'}
              </Text>
            </View>
          </View>
        </>
      )}

      {/* My Works / Render Queue Section */}
      <View className='works-head'>
        <Text className='works-head__title'>我的成片与任务</Text>
        <View className='works-filters'>
          <Text
            className={`works-filter ${filter === 'all' ? 'works-filter--active' : ''}`}
            onClick={() => setFilter('all')}
          >
            全部
          </Text>
          <Text
            className={`works-filter tabular ${filter === 'processing' ? 'works-filter--active' : ''}`}
            onClick={() => setFilter('processing')}
          >
            渲染中{renderingCount > 0 ? ` ${renderingCount}` : ''}
          </Text>
          <Text
            className={`works-filter ${filter === 'completed' ? 'works-filter--active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            已完成
          </Text>
        </View>
      </View>

      {tasks.length === 0 ? (
        <View className='ed-card works-empty'>
          <Text className='works-empty__txt'>
            {user ? '还没有生成记录，去创作台出你的第一条片子' : '登录后自动同步你的渲染队列与高清成片'}
          </Text>
          <View
            className='btn-obsidian'
            onClick={() => {
              tabStore.setIndex(1);
              Taro.switchTab({ url: '/pages/create/index' });
            }}
          >
            <Text>前往创作台 ✦</Text>
          </View>
        </View>
      ) : (
        tasks.map((task) => {
          const isDone = task.status === 'completed';
          const isFailed = task.status === 'failed';
          return (
            <View
              key={task.id}
              className='ed-card work-card'
              onClick={() => Taro.navigateTo({ url: `/pages/works-detail/index?id=${task.id}` })}
            >
              <View className={`work-thumb ${isDone ? 'work-thumb--done' : 'work-thumb--busy'}`}>
                {isDone ? (
                  <View className='work-thumb__dur mono-num'>
                    <Text>{formatDuration(task.actual_seconds)}</Text>
                  </View>
                ) : isFailed ? (
                  <Text className='work-thumb__fail'>失败</Text>
                ) : (
                  <View className='work-thumb__ring'>
                    <Text className='mono-num work-thumb__pct'>{task.progress}%</Text>
                  </View>
                )}
              </View>

              <View className='work-body'>
                <View>
                  <Text className='work-title'>{task.title}</Text>
                  <Text className='work-meta tabular'>
                    {STYLE_LABELS[task.style_id] || task.style_id} · {task.aspect_ratio}
                  </Text>
                </View>

                {isDone ? (
                  <View>
                    <Text className='work-settle tabular'>
                      实扣 {task.actual_credits} 分
                      {task.refunded_credits > 0 ? ` · 已自动退回 ${task.refunded_credits} 分` : ''}
                    </Text>
                    <View className='work-actions'>
                      <View
                        className='work-btn-ghost'
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyTitle(task);
                        }}
                      >
                        <Text>复制标题</Text>
                      </View>
                      <View
                        className='work-btn-black'
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickSave(task);
                        }}
                      >
                        <Text>存相册</Text>
                      </View>
                    </View>
                  </View>
                ) : isFailed ? (
                  <Text className='work-failed-note tabular'>
                    生成失败 · 预扣 {task.frozen_credits} 分已全额退回
                  </Text>
                ) : (
                  <View>
                    <View className='work-bar'>
                      <View className='work-bar__fill' style={{ width: `${task.progress}%` }} />
                    </View>
                    <Text className='work-settle tabular'>
                      {task.stage_label} · 预扣 {task.frozen_credits} 分
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })
      )}

      {/* Minimalist Settings List */}
      <View className='ed-card settings-card'>
        <View
          className='settings-row'
          onClick={() => Taro.navigateTo({ url: '/pages/pricing/index' })}
        >
          <Text className='settings-row__label'>套餐与积分规则</Text>
          <Text className='settings-row__arrow'>›</Text>
        </View>
        <View
          className='settings-row'
          onClick={() => Taro.navigateTo({ url: '/pages/redeem/index' })}
        >
          <Text className='settings-row__label'>限量 20 席兑换码核销</Text>
          <Text className='settings-row__arrow'>›</Text>
        </View>
        <View
          className='settings-row'
          onClick={() => Taro.showToast({ title: '企微客服与交流群二维码配置中', icon: 'none' })}
        >
          <Text className='settings-row__label'>人工客服 / 企微群</Text>
          <Text className='settings-row__arrow'>›</Text>
        </View>
        <View className='settings-row'>
          <Text className='settings-row__label'>隐私协议与备案号</Text>
          <Text className='settings-row__arrow'>›</Text>
        </View>
      </View>
    </View>
  );
}
