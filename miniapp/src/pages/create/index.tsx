import { useEffect, useState } from 'react';
import { ScrollView, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { api, getStoredToken } from '../../services/api';
import { draftStore } from '../../store/draftStore';
import { tabStore } from '../../store/tabStore';
import type { StyleId, TrackId, VoiceConfig } from '../../types/domain';
import './index.scss';

const DEFAULT_VOICES: VoiceConfig[] = [
  { id: 'zh_female_warm', name: '亲和知性女声', gender: 'female', sceneTag: '教育/大健康', sampleText: '' },
  { id: 'zh_male_finance', name: '沉稳财经男声', gender: 'male', sceneTag: '财经/研报', sampleText: '' },
  { id: 'zh_female_clear', name: '干练讲解女声', gender: 'female', sceneTag: '知识科普', sampleText: '' },
  { id: 'zh_male_story', name: '温和叙事男声', gender: 'male', sceneTag: '实拍混剪', sampleText: '' },
];

const STYLE_CARDS: Array<{ id: StyleId; name: string; rate: string; badge?: string }> = [
  { id: 'keyword_poster', name: '重点词大字报', rate: '10分/分' },
  { id: 'structured_ppt', name: '结构化卡片 PPT', rate: '10分/分' },
  { id: 'cinema_montage', name: '暗调实拍混剪', rate: '15分/分', badge: '推荐' },
  { id: 'ip_photo_talk', name: 'IP 照片口播', rate: '15分/分' },
];

const REWRITE_TRACKS: Array<{ id: TrackId; name: string }> = [
  { id: 'edu', name: '教育号' },
  { id: 'health', name: '大健康' },
  { id: 'finance', name: '财经研报' },
  { id: 'knowledge', name: '泛知识' },
];

const HOOK_OPTIONS = [
  { id: 'counter_intuitive', name: '反常识开头' },
  { id: 'pain_point', name: '痛点直击' },
  { id: 'list_3', name: '3点干货' },
  { id: 'deep_insight', name: '研报拆解' },
];

const LENGTH_OPTIONS = [
  { sec: 60, name: '60秒快评' },
  { sec: 120, name: '2分钟精讲' },
  { sec: 240, name: '3-5分钟深度' },
];

function formatMMSS(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function CreatePage() {
  const [mode, setMode] = useState<'paste' | 'rewrite'>('paste');
  const [scriptText, setScriptText] = useState('');
  const [rawText, setRawText] = useState('');
  const [sourceType, setSourceType] = useState<'pdf' | 'image' | 'article'>('article');
  const [rewriteTrack, setRewriteTrack] = useState<TrackId>('finance');
  const [hookStyle, setHookStyle] = useState('counter_intuitive');
  const [targetSec, setTargetSec] = useState(120);
  const [rewritePreview, setRewritePreview] = useState<{
    scriptText: string;
    estimatedSeconds: number;
  } | null>(null);

  const [styleId, setStyleId] = useState<StyleId>('keyword_poster');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('9:16');
  const [voices, setVoices] = useState<VoiceConfig[]>(DEFAULT_VOICES);
  const [voiceId, setVoiceId] = useState('zh_male_finance');
  const [speechRate, setSpeechRate] = useState(1.0);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [ipPhotos, setIpPhotos] = useState<string[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [estimate, setEstimate] = useState({ estimatedSeconds: 0, frozenCredits: 0 });
  const [submitting, setSubmitting] = useState(false);

  useDidShow(() => {
    tabStore.setIndex(1);
    const snap = draftStore.getState();
    setMode(snap.pendingMode);
    setStyleId(snap.pendingStyleId);
    setRewriteTrack(snap.activeTrack);
    const carried = draftStore.consumePendingScript();
    if (carried) {
      setScriptText(carried);
    }
    api
      .getBootstrap(snap.activeTrack)
      .then((res) => {
        if (res.voices?.length) setVoices(res.voices);
      })
      .catch(() => {});
    if (getStoredToken()) {
      api
        .getMe()
        .then((res) => setBalance(res.user.credits_balance))
        .catch(() => {});
    }
  });

  useEffect(() => {
    if (scriptText.trim().length < 10) {
      setEstimate({ estimatedSeconds: 0, frozenCredits: 0 });
      return;
    }
    const timer = setTimeout(() => {
      api
        .estimateCredits(scriptText, styleId, speechRate)
        .then(setEstimate)
        .catch(() => {
          const sec = Math.max(15, Math.ceil(scriptText.trim().length / (4.15 * speechRate)));
          const rate = styleId === 'cinema_montage' || styleId === 'ip_photo_talk' ? 15 : 10;
          setEstimate({ estimatedSeconds: sec, frozenCredits: Math.max(5, Math.ceil((sec / 60) * rate)) });
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [scriptText, styleId, speechRate]);

  const ensureLoggedIn = async () => {
    if (getStoredToken()) return true;
    try {
      const res = await api.loginWithWechat();
      setBalance(res.user.credits_balance);
      return true;
    } catch (err) {
      Taro.showToast({ title: (err as Error).message || '请先登录', icon: 'none' });
      return false;
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const res = await Taro.getClipboardData();
      if (res.data) {
        setScriptText(res.data);
      }
    } catch {
      Taro.showToast({ title: '剪贴板为空', icon: 'none' });
    }
  };

  const handleChooseIpPhotos = async () => {
    try {
      const res = await Taro.chooseMedia({ count: 9, mediaType: ['image'] });
      const paths = res.tempFiles.map((f) => f.tempFilePath);
      setIpPhotos((prev) => [...prev, ...paths].slice(0, 20));
    } catch {
      // user cancelled
    }
  };

  const handlePickVoice = () => {
    Taro.showActionSheet({
      itemList: voices.map((v) => `${v.name}（${v.sceneTag}）`),
      success: (res) => {
        const picked = voices[res.tapIndex];
        if (picked) setVoiceId(picked.id);
      },
    });
  };

  const handleRewrite = async () => {
    if (!(await ensureLoggedIn())) return;
    if (rawText.trim().length < 15) {
      Taro.showToast({ title: '请输入至少 15 字原始资料', icon: 'none' });
      return;
    }
    try {
      const res = await api.rewriteScript({
        rawText,
        trackId: rewriteTrack,
        hookStyle,
        targetDurationSec: targetSec,
      });
      setRewritePreview({ scriptText: res.scriptText, estimatedSeconds: res.estimatedSeconds });
      Taro.showToast({ title: '黄金 3 秒口播稿已生成', icon: 'success' });
    } catch (err) {
      Taro.showToast({ title: (err as Error).message, icon: 'none' });
    }
  };

  const handlePolishDirect = async () => {
    if (scriptText.trim().length < 15) {
      Taro.showToast({ title: '请先输入至少 15 字文案', icon: 'none' });
      return;
    }
    if (!(await ensureLoggedIn())) return;
    try {
      const res = await api.rewriteScript({
        rawText: scriptText,
        trackId: draftStore.getState().activeTrack,
        hookStyle: 'counter_intuitive',
      });
      setScriptText(res.scriptText);
      Taro.showToast({ title: 'AI 润色完成', icon: 'success' });
    } catch (err) {
      Taro.showToast({ title: (err as Error).message, icon: 'none' });
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!(await ensureLoggedIn())) return;
    if (scriptText.trim().length < 20) {
      Taro.showToast({ title: '口播文案至少需要 20 字', icon: 'none' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createTask({
        trackId: draftStore.getState().activeTrack,
        styleId,
        aspectRatio,
        scriptText,
        voiceId,
        speechRate,
        bgmEnabled,
      });
      setBalance(res.balanceAfter);
      Taro.showToast({ title: '已加入渲染队列', icon: 'success' });
      setTimeout(() => {
        tabStore.setIndex(3);
        Taro.switchTab({ url: '/pages/profile/index' });
      }, 600);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('积分余额不足')) {
        Taro.showModal({
          title: '积分余额不足',
          content: '可立即微信支付购买 ¥39 首单尝鲜包，或输入限量体验兑换码免费领 300 积分。',
          confirmText: '去充值',
          cancelText: '输兑换码',
          success: (res) => {
            if (res.confirm) Taro.navigateTo({ url: '/pages/pricing/index' });
            else if (res.cancel) Taro.navigateTo({ url: '/pages/redeem/index' });
          },
        });
      } else {
        Taro.showToast({ title: msg, icon: 'none' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const currentVoice = voices.find((v) => v.id === voiceId) || voices[0];

  return (
    <View className={mode === 'paste' ? 'page-shell--composer' : 'page-shell'}>
      {/* Editorial Mode Switcher */}
      <View className='composer-mode-bar'>
        <View
          className={`composer-mode-pill ${mode === 'paste' ? 'composer-mode-pill--obsidian' : ''}`}
          onClick={() => setMode('paste')}
        >
          <Text>口播文案直出</Text>
        </View>
        <View
          className={`composer-mode-pill ${mode === 'rewrite' ? 'composer-mode-pill--pine' : ''}`}
          onClick={() => setMode('rewrite')}
        >
          <Text>AI 洗稿 · PDF/图/长文</Text>
        </View>
      </View>

      {mode === 'rewrite' ? (
        <>
          {/* Source Ingestion Bento Card */}
          <View className='ed-card'>
            <View className='composer-sec-head'>
              <Text className='composer-sec-title'>导入原始资料</Text>
              <Text className='eyebrow'>SOURCE INGEST</Text>
            </View>

            <View className='ingest-grid'>
              <View
                className={`ingest-tile ${sourceType === 'pdf' ? 'ingest-tile--active' : ''}`}
                onClick={() => {
                  setSourceType('pdf');
                  Taro.showToast({ title: 'PDF 上传接入中，当前可直接粘贴文本', icon: 'none' });
                }}
              >
                <Text className='ingest-tile__icon'>▤</Text>
                <Text className='ingest-tile__label'>传 PDF / 研报</Text>
              </View>
              <View
                className={`ingest-tile ${sourceType === 'image' ? 'ingest-tile--active' : ''}`}
                onClick={() => {
                  setSourceType('image');
                  Taro.showToast({ title: 'OCR 识图接入中，当前可直接粘贴文本', icon: 'none' });
                }}
              >
                <Text className='ingest-tile__icon'>◎</Text>
                <Text className='ingest-tile__label'>拍照 / 选图识字</Text>
              </View>
              <View
                className={`ingest-tile ${sourceType === 'article' ? 'ingest-tile--active' : ''}`}
                onClick={() => setSourceType('article')}
              >
                <Text className='ingest-tile__icon'>☰</Text>
                <Text className='ingest-tile__label'>粘贴文章/笔记</Text>
              </View>
            </View>

            <View className='inset-textarea-wrap'>
              <Textarea
                value={rawText}
                onInput={(e) => setRawText(e.detail.value)}
                maxlength={4000}
                placeholder='粘贴研报摘要、政策原文或课程笔记，AI 将自动提炼前 3 秒钩子并改写为高完播口播稿...'
                className='inset-textarea'
              />
            </View>
          </View>

          {/* Editorial Rewrite Recipe Card */}
          <View className='ed-card'>
            <View className='composer-sec-head'>
              <Text className='composer-sec-title'>口播改写配方</Text>
              <Text className='eyebrow'>REWRITE RECIPE</Text>
            </View>

            <Text className='recipe-label'>目标赛道</Text>
            <View className='chip-wrap'>
              {REWRITE_TRACKS.map((t) => (
                <View
                  key={t.id}
                  className={`ed-chip ${rewriteTrack === t.id ? 'ed-chip--obsidian' : ''}`}
                  onClick={() => setRewriteTrack(t.id)}
                >
                  <Text>{t.name}</Text>
                </View>
              ))}
            </View>

            <Text className='recipe-label'>开头结构</Text>
            <View className='chip-wrap'>
              {HOOK_OPTIONS.map((h) => (
                <View
                  key={h.id}
                  className={`ed-chip ${hookStyle === h.id ? 'ed-chip--pine' : ''}`}
                  onClick={() => setHookStyle(h.id)}
                >
                  <Text>{h.name}</Text>
                </View>
              ))}
            </View>

            <Text className='recipe-label'>目标时长</Text>
            <View className='chip-wrap'>
              {LENGTH_OPTIONS.map((l) => (
                <View
                  key={l.sec}
                  className={`ed-chip tabular ${targetSec === l.sec ? 'ed-chip--obsidian' : ''}`}
                  onClick={() => setTargetSec(l.sec)}
                >
                  <Text>{l.name}</Text>
                </View>
              ))}
            </View>

            <View className='btn-obsidian' style={{ marginTop: '28rpx' }} onClick={handleRewrite}>
              <Text>一键洗成爆款口播稿</Text>
            </View>
          </View>

          {/* Generated Proof Sheet Preview */}
          {rewritePreview ? (
            <View className='ed-card ed-card--low'>
              <View className='proof-head'>
                <View className='badge-vermilion'>
                  <Text>黄金 3 秒钩子已生成</Text>
                </View>
                <Text className='mono-num proof-meta'>
                  {rewritePreview.scriptText.length} 字 · {formatMMSS(rewritePreview.estimatedSeconds)}
                </Text>
              </View>
              <Text className='proof-body'>“{rewritePreview.scriptText}”</Text>
              <View
                className='btn-pine'
                onClick={() => {
                  setScriptText(rewritePreview.scriptText);
                  setMode('paste');
                }}
              >
                <Text>导入创作台直接出片 →</Text>
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <>
          {/* Distraction-Free Script Paper Card */}
          <View className='ed-card'>
            <View className='script-toolbar'>
              <Text className='eyebrow'>SCRIPT · 口播文稿</Text>
              <View className='script-toolbar__actions'>
                <Text className='script-tool-link' onClick={handlePasteClipboard}>
                  粘贴
                </Text>
                <Text
                  className='script-tool-link'
                  onClick={() => {
                    tabStore.setIndex(2);
                    Taro.switchTab({ url: '/pages/resources/index' });
                  }}
                >
                  选文案
                </Text>
                <View className='badge-pine' onClick={handlePolishDirect}>
                  <Text>✦ AI润色</Text>
                </View>
              </View>
            </View>

            <Textarea
              value={scriptText}
              onInput={(e) => setScriptText(e.detail.value)}
              maxlength={3000}
              placeholder='粘贴你的口播文案（至少 20 字），系统将自动语义分镜、配音、高亮字幕并按视频号安全区渲染成片...'
              className='script-textarea'
            />

            <View className='script-foot'>
              <Text className='script-foot__count tabular'>
                {scriptText.trim().length} 字 · 预计 {formatMMSS(estimate.estimatedSeconds)}
              </Text>
              <View
                className='badge-muted'
                onClick={() => Taro.showToast({ title: '定位卡配置将在 M2 开放自定义', icon: 'none' })}
              >
                <Text>定位卡：默认人设 ▾</Text>
              </View>
            </View>
          </View>

          {/* Visual Style Filmstrip Selector */}
          <View className='composer-sec-head' style={{ marginBottom: '16rpx' }}>
            <Text className='composer-sec-title'>视觉模板 · 4选1</Text>
            <Text className='eyebrow'>TEMPLATE</Text>
          </View>

          <ScrollView scrollX enhanced showScrollbar={false} className='tpl-scroll'>
            <View className='tpl-row'>
              {STYLE_CARDS.map((card) => {
                const selected = styleId === card.id;
                return (
                  <View
                    key={card.id}
                    className={`tpl-card ${selected ? 'tpl-card--selected' : ''}`}
                    onClick={() => setStyleId(card.id)}
                  >
                    <View className={`tpl-thumb tpl-thumb--${card.id}`}>
                      {selected ? (
                        <View className='tpl-check'>
                          <Text>✓</Text>
                        </View>
                      ) : card.badge ? (
                        <View className='tpl-rec'>
                          <View className='tpl-rec__dot' />
                          <Text>{card.badge}</Text>
                        </View>
                      ) : null}
                      {card.id === 'keyword_poster' ? (
                        <Text className='tpl-thumb__kw'>重点词大字</Text>
                      ) : card.id === 'structured_ppt' ? (
                        <View className='tpl-thumb__ppt'>
                          <Text className='mono-num tpl-thumb__ppt-k'>01 · PPT</Text>
                          <View className='tpl-thumb__line tpl-thumb__line--1' />
                          <View className='tpl-thumb__line tpl-thumb__line--2' />
                        </View>
                      ) : card.id === 'cinema_montage' ? (
                        <Text className='tpl-thumb__cin'>24FPS</Text>
                      ) : (
                        <Text className='tpl-thumb__cin'>IP PORTRAIT</Text>
                      )}
                    </View>
                    <Text className='tpl-card__name'>{card.name}</Text>
                    <Text className='tpl-card__rate tabular'>{card.rate}</Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          {/* Conditional IP Photo Upload Slot when IP Photo Talk is selected */}
          {styleId === 'ip_photo_talk' ? (
            <View className='ed-card ed-card--low'>
              <View className='composer-sec-head'>
                <Text className='composer-sec-title'>IP 形象照片集</Text>
                <Text className='mono-num ip-count'>已选 {ipPhotos.length}/20 张</Text>
              </View>
              <Text className='ip-hint'>
                上传你的个人/讲师/门店高清照，渲染引擎将自动做缓动运镜与安全区排版。
              </Text>
              <View className='btn-outline' style={{ marginTop: '18rpx' }} onClick={handleChooseIpPhotos}>
                <Text>+ 从相册选择 IP 照片</Text>
              </View>
            </View>
          ) : null}

          {/* Compact Director Parameters Bento Card */}
          <View className='ed-card param-card'>
            <View className='param-row'>
              <Text className='param-row__label'>画幅比例</Text>
              <View className='param-row__ctrl'>
                <View
                  className={`ed-chip ${aspectRatio === '9:16' ? 'ed-chip--obsidian' : ''}`}
                  onClick={() => setAspectRatio('9:16')}
                >
                  <Text>9:16 竖屏(安全区校准)</Text>
                </View>
                <View
                  className={`ed-chip ${aspectRatio === '16:9' ? 'ed-chip--obsidian' : ''}`}
                  onClick={() => setAspectRatio('16:9')}
                >
                  <Text>16:9</Text>
                </View>
              </View>
            </View>

            <View className='param-row'>
              <View>
                <Text className='param-row__label'>配音音色</Text>
                <Text className='param-row__sub'>{currentVoice?.name}</Text>
              </View>
              <View className='param-row__ctrl'>
                <View
                  className='badge-pine'
                  onClick={() => Taro.showToast({ title: `试听：${currentVoice?.name}`, icon: 'none' })}
                >
                  <Text>试听</Text>
                </View>
                <Text className='param-row__more' onClick={handlePickVoice}>
                  全部 / 克隆 ›
                </Text>
              </View>
            </View>

            <View className='param-row param-row--col'>
              <View className='param-row__top'>
                <Text className='param-row__label'>语速与配乐</Text>
                <View className='param-row__ctrl'>
                  {[0.9, 1.0, 1.1, 1.2].map((r) => (
                    <View
                      key={r}
                      className={`speed-pill mono-num ${speechRate === r ? 'speed-pill--active' : ''}`}
                      onClick={() => setSpeechRate(r)}
                    >
                      <Text>{r}x</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View className='param-row__bgm' onClick={() => setBgmEnabled(!bgmEnabled)}>
                <Text className='param-row__bgm-txt tabular'>智能配乐 · -16 LUFS 自动避让</Text>
                <View className={`ed-switch ${bgmEnabled ? 'ed-switch--on' : ''}`}>
                  <View className='ed-switch__knob' />
                </View>
              </View>
            </View>
          </View>

          {/* Elevated Sticky Checkout Bar */}
          <View className='composer-sticky'>
            <View className='composer-sticky__info'>
              <Text className='composer-sticky__cost tabular'>
                预扣 {estimate.frozenCredits} 积分
              </Text>
              <Text className='composer-sticky__sub tabular'>
                按实长结算 · 多退少不补{balance !== null ? ` · 余额 ${balance}` : ''}
              </Text>
            </View>
            <View className='btn-obsidian composer-sticky__btn' onClick={handleSubmit}>
              <Text>{submitting ? '提交中...' : '生成视频 ✦'}</Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}
