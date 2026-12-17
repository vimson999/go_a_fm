import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SubtitleBar } from '../components/SubtitleBar';
import { FONT_SANS, SAFE, type EduScene, type RenderJobProps } from '../types';

const PALETTE = {
  bgTop: '#0D1E1B',
  bgBottom: '#152F2A',
  cardBg: 'rgba(255, 255, 255, 0.07)',
  cardBorder: 'rgba(255, 255, 255, 0.16)',
  white: '#F8FAFC',
  soft: '#CBD5E1',
  muted: '#94A3B8',
  gold: '#FDE047',
  mint: '#34D399',
  cyan: '#38BDF8',
  coral: '#FB7185',
};

const SceneCanvas: React.FC<{ scene: EduScene; index: number; total: number }> = ({
  scene,
  index,
  total,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 170, mass: 0.85 },
  });

  const yOffset = interpolate(enter, [0, 1], [28, 0]);
  const points = scene.points && scene.points.length > 0 ? scene.points : [scene.subline || scene.headline];

  const renderBody = () => {
    if (scene.layoutType === 'hook_title') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28, marginTop: 30 }}>
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(253, 224, 71, 0.16), rgba(52, 211, 153, 0.10))',
              border: '2px solid rgba(253, 224, 71, 0.45)',
              borderRadius: 28,
              padding: '38px 36px',
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 700, color: PALETTE.gold, marginBottom: 14 }}>
              核心看点
            </div>
            <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.25, color: PALETTE.white }}>
              {scene.headline}
            </div>
          </div>

          {scene.subline && (
            <div
              style={{
                background: PALETTE.cardBg,
                border: `1.5px solid ${PALETTE.cardBorder}`,
                borderRadius: 22,
                padding: '26px 32px',
                fontSize: 34,
                fontWeight: 600,
                lineHeight: 1.45,
                color: PALETTE.soft,
              }}
            >
              {scene.subline}
            </div>
          )}

          {scene.keyword && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
              <span
                style={{
                  background: PALETTE.gold,
                  color: '#0D1E1B',
                  fontWeight: 900,
                  fontSize: 30,
                  padding: '10px 24px',
                  borderRadius: 999,
                }}
              >
                关键词 · {scene.keyword}
              </span>
            </div>
          )}
        </div>
      );
    }

    if (scene.layoutType === 'compare_vs') {
      const wrong = scene.wrongItems?.length ? scene.wrongItems : points.slice(0, 2);
      const right = scene.rightItems?.length ? scene.rightItems : points.slice(2, 4);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 18 }}>
          <div
            style={{
              background: 'rgba(251, 113, 133, 0.12)',
              border: '2px solid rgba(251, 113, 133, 0.45)',
              borderRadius: 24,
              padding: '26px 30px',
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 800, color: PALETTE.coral, marginBottom: 14 }}>
              ✕ {scene.wrongLabel || '常见误区'}
            </div>
            {(wrong.length ? wrong : ['只顾表面数量，忽略核心规律']).map((item, idx) => (
              <div key={idx} style={{ fontSize: 32, color: PALETTE.white, fontWeight: 600, marginBottom: 10 }}>
                • {item}
              </div>
            ))}
          </div>

          <div
            style={{
              background: 'rgba(52, 211, 153, 0.12)',
              border: '2px solid rgba(52, 211, 153, 0.45)',
              borderRadius: 24,
              padding: '26px 30px',
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 800, color: PALETTE.mint, marginBottom: 14 }}>
              ✓ {scene.rightLabel || '正确做法'}
            </div>
            {(right.length ? right : [scene.subline || '抓住底层逻辑做针对性拆解']).map((item, idx) => (
              <div key={idx} style={{ fontSize: 32, color: PALETTE.white, fontWeight: 700, marginBottom: 10 }}>
                • {item}
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (scene.layoutType === 'formula_derive') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 16 }}>
          {points.slice(0, 4).map((pt, idx) => {
            const itemAnim = spring({
              frame: Math.max(0, frame - idx * 8),
              fps,
              config: { damping: 16, stiffness: 180 },
            });
            return (
              <div
                key={idx}
                style={{
                  opacity: itemAnim,
                  transform: `translateY(${(1 - itemAnim) * 20}px)`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  background: PALETTE.cardBg,
                  border: `1.5px solid ${PALETTE.cardBorder}`,
                  borderRadius: 20,
                  padding: '22px 26px',
                }}
              >
                <div
                  style={{
                    minWidth: 52,
                    height: 52,
                    borderRadius: 14,
                    background: 'rgba(56, 189, 248, 0.2)',
                    border: '1.5px solid rgba(56, 189, 248, 0.5)',
                    color: PALETTE.cyan,
                    fontSize: 28,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {idx + 1}
                </div>
                <div style={{ fontSize: 33, fontWeight: 700, lineHeight: 1.38, color: PALETTE.white }}>
                  {pt}
                </div>
              </div>
            );
          })}

          {(scene.formulaResult || scene.keyword) && (
            <div
              style={{
                marginTop: 8,
                background: 'linear-gradient(135deg, rgba(253, 224, 71, 0.22), rgba(253, 224, 71, 0.08))',
                border: '2px solid rgba(253, 224, 71, 0.65)',
                borderRadius: 22,
                padding: '24px 30px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 24, color: PALETTE.gold, fontWeight: 700, marginBottom: 6 }}>
                结论 / 核心公式
              </div>
              <div style={{ fontSize: 44, color: PALETTE.white, fontWeight: 900 }}>
                {scene.formulaResult || scene.keyword}
              </div>
            </div>
          )}
        </div>
      );
    }

    // bullet_cards or takeaway_summary
    const isSummary = scene.layoutType === 'takeaway_summary';
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 18 }}>
        {points.slice(0, 4).map((pt, idx) => {
          const itemAnim = spring({
            frame: Math.max(0, frame - idx * 7),
            fps,
            config: { damping: 16, stiffness: 180 },
          });
          return (
            <div
              key={idx}
              style={{
                opacity: itemAnim,
                transform: `translateX(${(1 - itemAnim) * 24}px)`,
                background: isSummary ? 'rgba(52, 211, 153, 0.10)' : PALETTE.cardBg,
                border: `1.5px solid ${isSummary ? 'rgba(52, 211, 153, 0.38)' : PALETTE.cardBorder}`,
                borderRadius: 22,
                padding: '24px 28px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 16,
              }}
            >
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: isSummary ? PALETTE.mint : PALETTE.gold,
                  marginTop: 2,
                }}
              >
                0{idx + 1}
              </span>
              <span style={{ fontSize: 33, fontWeight: 700, lineHeight: 1.4, color: PALETTE.white }}>
                {pt}
              </span>
            </div>
          );
        })}

        {scene.subline && (
          <div
            style={{
              marginTop: 6,
              padding: '18px 24px',
              borderLeft: `6px solid ${PALETTE.gold}`,
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '0 16px 16px 0',
              fontSize: 30,
              fontWeight: 600,
              color: PALETTE.soft,
            }}
          >
            {scene.subline}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.side,
        right: SAFE.side,
        top: SAFE.stageTop,
        height: SAFE.stageHeight,
        opacity: enter,
        transform: `translateY(${yOffset}px)`,
        fontFamily: FONT_SANS,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span
          style={{
            background: 'rgba(52, 211, 153, 0.18)',
            border: '1px solid rgba(52, 211, 153, 0.45)',
            color: PALETTE.mint,
            fontSize: 26,
            fontWeight: 800,
            padding: '8px 20px',
            borderRadius: 999,
          }}
        >
          {scene.kicker}
        </span>
        <span style={{ fontSize: 24, fontWeight: 700, color: PALETTE.muted }}>
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>

      {scene.layoutType !== 'hook_title' && (
        <div
          style={{
            fontSize: 48,
            fontWeight: 900,
            lineHeight: 1.24,
            color: PALETTE.white,
            marginBottom: 10,
          }}
        >
          {scene.headline}
        </div>
      )}

      {renderBody()}
    </div>
  );
};

export const EduKnowledgeCards: React.FC<RenderJobProps> = ({
  title,
  audioSrc,
  scenes,
  cues,
}) => {
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(165deg, ${PALETTE.bgTop} 0%, ${PALETTE.bgBottom} 100%)`,
        fontFamily: FONT_SANS,
      }}
    >
      {/* Subtle Chalkboard Dot Pattern */}
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1.5px, transparent 1.5px)',
          backgroundSize: '36px 36px',
          opacity: 0.45,
        }}
      />

      {audioSrc ? <Audio src={audioSrc} /> : null}

      {/* Top Safe Header */}
      <div
        style={{
          position: 'absolute',
          left: SAFE.side,
          right: SAFE.side,
          top: SAFE.topBarY,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: PALETTE.muted,
          fontSize: 24,
          fontWeight: 700,
          zIndex: 20,
        }}
      >
        <span style={{ maxWidth: 680, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {title}
        </span>
        <span style={{ fontSize: 20, opacity: 0.72 }}>AI辅助生成</span>
      </div>

      {scenes.map((scene, idx) => {
        const from = Math.max(0, Math.round(scene.startSec * fps));
        const end =
          idx === scenes.length - 1
            ? durationInFrames
            : Math.min(durationInFrames, Math.max(from + 1, Math.round(scene.endSec * fps)));
        const dur = Math.max(1, end - from);
        return (
          <Sequence key={scene.id} from={from} durationInFrames={dur}>
            <SceneCanvas scene={scene} index={idx} total={scenes.length} />
          </Sequence>
        );
      })}

      <SubtitleBar cues={cues} />
    </AbsoluteFill>
  );
};
