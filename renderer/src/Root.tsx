import React from 'react';
import { Composition } from 'remotion';
import { EduKnowledgeCards } from './compositions/EduKnowledgeCards';
import { IpPhotoTalk } from './compositions/IpPhotoTalk';
import { FPS, HEIGHT, WIDTH, type RenderJobProps } from './types';

const DEFAULT_PROPS: RenderJobProps = {
  title: '教研演示样片',
  styleId: 'structured_ppt',
  durationSec: 15,
  audioSrc: '',
  photoUrls: [],
  scenes: [
    {
      id: 's1',
      startSec: 0,
      endSec: 15,
      layoutType: 'hook_title',
      kicker: '教研示范',
      headline: '粘贴讲义，自动生成 9:16 竖屏课程',
      keyword: '化曲为直',
      subline: '支持公式推导、要点卡片与误区对比',
    },
  ],
  cues: [{ id: 1, startSec: 0, endSec: 5, text: '欢迎使用晓山明智影工坊', highlight: '智影工坊' }],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition<any, RenderJobProps>
        id="EduKnowledgeCards"
        component={EduKnowledgeCards}
        durationInFrames={FPS * 15}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_PROPS}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(30, Math.ceil((props.durationSec || 15) * FPS)),
        })}
      />
      <Composition<any, RenderJobProps>
        id="IpPhotoTalk"
        component={IpPhotoTalk}
        durationInFrames={FPS * 15}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ ...DEFAULT_PROPS, styleId: 'ip_photo_talk' }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(30, Math.ceil((props.durationSec || 15) * FPS)),
        })}
      />
    </>
  );
};
