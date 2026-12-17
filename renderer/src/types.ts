export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const SAFE = {
  side: 84,
  contentWidth: 1080 - 84 * 2, // 912px
  topBarY: 186,
  stageTop: 252,
  stageHeight: 996, // y = 252 .. 1248
  subtitleTop: 1266,
  subtitleHeight: 132, // y = 1266 .. 1398
};

export const FONT_SANS =
  '"PingFang SC", "Hiragino Sans GB", "SF Pro Display", "Microsoft YaHei", sans-serif';

export type SceneLayoutType =
  | 'hook_title'
  | 'formula_derive'
  | 'compare_vs'
  | 'bullet_cards'
  | 'takeaway_summary';

export interface SubtitleCue {
  id: number;
  startSec: number;
  endSec: number;
  text: string;
  highlight?: string;
}

export interface EduScene {
  id: string;
  startSec: number;
  endSec: number;
  layoutType: SceneLayoutType;
  kicker: string;
  headline: string;
  keyword?: string;
  subline?: string;
  points?: string[];
  formulaResult?: string;
  wrongLabel?: string;
  wrongItems?: string[];
  rightLabel?: string;
  rightItems?: string[];
}

export type RenderJobProps = {
  title: string;
  styleId: 'structured_ppt' | 'ip_photo_talk';
  durationSec: number;
  audioSrc: string;
  photoUrls: string[];
  scenes: EduScene[];
  cues: SubtitleCue[];
};
