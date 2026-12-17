import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT_SANS, SAFE, type SubtitleCue } from '../types';

export const SubtitleBar: React.FC<{ cues: SubtitleCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const activeCue = cues.find((c) => currentSec >= c.startSec && currentSec < c.endSec);
  if (!activeCue) return null;

  const cueStartFrame = Math.round(activeCue.startSec * fps);
  const localFrame = Math.max(0, frame - cueStartFrame);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.78 },
  });

  const renderText = () => {
    if (!activeCue.highlight || !activeCue.text.includes(activeCue.highlight)) {
      return activeCue.text;
    }
    const idx = activeCue.text.indexOf(activeCue.highlight);
    const before = activeCue.text.slice(0, idx);
    const hit = activeCue.text.slice(idx, idx + activeCue.highlight.length);
    const after = activeCue.text.slice(idx + activeCue.highlight.length);
    return (
      <>
        {before}
        <span style={{ color: '#FDE047', fontWeight: 900 }}>{hit}</span>
        {after}
      </>
    );
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.side,
        right: SAFE.side,
        top: SAFE.subtitleTop,
        height: SAFE.subtitleHeight,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div
        style={{
          transform: `translateY(${(1 - pop) * 12}px) scale(${0.95 + pop * 0.05})`,
          backgroundColor: 'rgba(8, 18, 15, 0.88)',
          border: '2px solid rgba(255, 255, 255, 0.18)',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.42)',
          borderRadius: 24,
          padding: '15px 30px',
          maxWidth: SAFE.contentWidth,
          textAlign: 'center',
          fontFamily: FONT_SANS,
          fontSize: 40,
          lineHeight: 1.32,
          fontWeight: 800,
          color: '#F8FAFC',
          letterSpacing: '0.02em',
        }}
      >
        {renderText()}
      </div>
    </div>
  );
};
