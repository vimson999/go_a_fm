import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SubtitleBar } from '../components/SubtitleBar';
import { FONT_SANS, SAFE, type RenderJobProps } from '../types';

export const IpPhotoTalk: React.FC<RenderJobProps> = ({
  title,
  audioSrc,
  photoUrls,
  scenes,
  cues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  let activeIdx = scenes.findIndex((s) => currentSec >= s.startSec && currentSec < s.endSec);
  if (activeIdx < 0) activeIdx = Math.max(0, scenes.length - 1);
  const scene = scenes[activeIdx];

  const sceneStartFrame = scene ? Math.round(scene.startSec * fps) : 0;
  const sceneEndFrame = scene ? Math.max(sceneStartFrame + 15, Math.round(scene.endSec * fps)) : 90;
  const localFrame = Math.max(0, frame - sceneStartFrame);
  const durationFrames = Math.max(15, sceneEndFrame - sceneStartFrame);

  const zoomEven = activeIdx % 2 === 0;
  const scale = interpolate(
    localFrame,
    [0, durationFrames],
    zoomEven ? [1.02, 1.12] : [1.12, 1.03],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const panX = interpolate(
    localFrame,
    [0, durationFrames],
    zoomEven ? [-14, 14] : [14, -14],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const cardEnter = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 175 },
  });

  const photoUrl =
    photoUrls && photoUrls.length > 0 ? photoUrls[activeIdx % photoUrls.length] : '';

  const leadPoint =
    scene?.points && scene.points.length > 0
      ? scene.points[0]
      : scene?.subline || scene?.headline || '';

  return (
    <AbsoluteFill style={{ backgroundColor: '#121816', fontFamily: FONT_SANS }}>
      {audioSrc ? <Audio src={audioSrc} /> : null}

      {/* Full-bleed Photo with Ken Burns Motion or Editorial Fallback */}
      {photoUrl ? (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <Img
            src={photoUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${scale}) translateX(${panX}px)`,
            }}
          />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            background: 'linear-gradient(155deg, #172A24 0%, #0E1513 55%, #1E2422 100%)',
          }}
        />
      )}

      {/* Top & Bottom Cinematic Scrims (leaves middle portrait unobstructed) */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(10,16,14,0.82) 0%, rgba(10,16,14,0.20) 34%, rgba(10,16,14,0.18) 56%, rgba(10,16,14,0.88) 100%)',
        }}
      />

      {/* Top Safe Masthead */}
      <div
        style={{
          position: 'absolute',
          left: SAFE.side,
          right: SAFE.side,
          top: SAFE.topBarY,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'rgba(248, 250, 252, 0.85)',
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        <span style={{ maxWidth: 680, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {title}
        </span>
        <span style={{ fontSize: 20, opacity: 0.72 }}>AI辅助生成</span>
      </div>

      {/* Top Callout Headline (stays in top dark zone above face) */}
      {scene ? (
        <div
          style={{
            position: 'absolute',
            left: SAFE.side,
            right: SAFE.side,
            top: SAFE.stageTop,
            opacity: cardEnter,
            transform: `translateY(${(1 - cardEnter) * 18}px)`,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              background: '#D9482B',
              color: '#FFFFFF',
              fontSize: 24,
              fontWeight: 800,
              padding: '6px 18px',
              borderRadius: 999,
              marginBottom: 14,
            }}
          >
            {scene.kicker}
          </span>
          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              lineHeight: 1.24,
              color: '#FFFFFF',
              textShadow: '0 4px 18px rgba(0, 0, 0, 0.55)',
            }}
          >
            {scene.headline}
          </div>
        </div>
      ) : null}

      {/* Floating Editorial Keypoint Card (below portrait center, right above SubtitleBar) */}
      {scene && leadPoint ? (
        <div
          style={{
            position: 'absolute',
            left: SAFE.side,
            right: SAFE.side,
            bottom: 1920 - SAFE.subtitleTop + 26,
            opacity: cardEnter,
            transform: `translateY(${(1 - cardEnter) * 16}px)`,
            background: 'rgba(247, 245, 240, 0.94)',
            borderRadius: 22,
            padding: '22px 28px',
            boxShadow: '0 18px 42px rgba(0, 0, 0, 0.35)',
          }}
        >
          {scene.keyword && (
            <div style={{ fontSize: 24, fontWeight: 800, color: '#1B5E4B', marginBottom: 6 }}>
              重点笔记 · {scene.keyword}
            </div>
          )}
          <div style={{ fontSize: 33, fontWeight: 800, lineHeight: 1.38, color: '#141414' }}>
            {leadPoint}
          </div>
        </div>
      ) : null}

      <SubtitleBar cues={cues} />
    </AbsoluteFill>
  );
};
