import { useEffect, useState } from 'react';
import { Text, Video, View } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { api } from '../../services/api';
import type { RenderTask } from '../../types/domain';
import './index.scss';

export default function WorksDetailPage() {
  const router = useRouter();
  const taskId = router.params.id || '';
  const [task, setTask] = useState<RenderTask | null>(null);

  useEffect(() => {
    if (!taskId) return;
    api
      .getTask(taskId)
      .then((res) => setTask(res.task))
      .catch(() => {});
  }, [taskId]);

  const handleSaveToAlbum = async () => {
    if (!task?.video_url) return;
    try {
      Taro.showLoading({ title: '下载成片中...' });
      const dl = await Taro.downloadFile({ url: task.video_url });
      await Taro.saveVideoToPhotosAlbum({ filePath: dl.tempFilePath });
      Taro.hideLoading();
      Taro.showToast({ title: '已保存到手机相册', icon: 'success' });
    } catch (err) {
      Taro.hideLoading();
      Taro.showToast({ title: (err as Error).message || '保存失败', icon: 'none' });
    }
  };

  if (!task) {
    return (
      <View className='page-shell--sub'>
        <View className='ed-card'>
          <Text style={{ color: '#726d64' }}>加载作品详情中...</Text>
        </View>
      </View>
    );
  }

  let titles: string[] = [];
  try {
    titles = JSON.parse(task.publish_titles_json || '[]');
  } catch {
    titles = [];
  }

  return (
    <View className='page-shell--sub'>
      <View className='ed-card ed-card--lg'>
        <Text className='eyebrow' style={{ display: 'block', marginBottom: '8rpx' }}>
          RENDER OUTPUT · {task.aspect_ratio}
        </Text>
        <Text className='detail-title'>{task.title}</Text>

        {task.video_url ? (
          <Video src={task.video_url} controls className='detail-video' />
        ) : (
          <View className='detail-placeholder'>
            <Text className='detail-placeholder__txt tabular'>
              {task.stage_label} · {task.progress}%
            </Text>
          </View>
        )}

        <View className='detail-meta-row tabular'>
          <Text className='detail-meta-txt'>
            {task.status === 'completed'
              ? `成片 ${task.actual_seconds ?? 0} 秒 · 实扣 ${task.actual_credits ?? 0} 积分${
                  task.refunded_credits > 0 ? `（已退回 ${task.refunded_credits} 分）` : ''
                }`
              : `预扣 ${task.frozen_credits} 积分`}
          </Text>
        </View>

        {task.video_url ? (
          <View className='btn-obsidian' onClick={handleSaveToAlbum}>
            <Text>保存到手机相册</Text>
          </View>
        ) : null}
      </View>

      {titles.length > 0 ? (
        <View className='ed-card ed-card--lg'>
          <Text className='detail-sec-title'>配套发布标题（点击一键复制）</Text>
          {titles.map((t, idx) => (
            <View
              key={idx}
              className='detail-title-item'
              onClick={() => Taro.setClipboardData({ data: t })}
            >
              <Text className='detail-title-item__txt'>{t}</Text>
              <Text className='detail-title-item__copy'>复制</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View className='compliance-box'>
        <Text>本作品由 AI 辅助生成，云端保留 30 天，请及时下载保存至手机相册。</Text>
      </View>
    </View>
  );
}
