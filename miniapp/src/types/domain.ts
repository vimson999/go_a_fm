export type TrackId = 'edu' | 'health' | 'finance' | 'knowledge';
export type StyleId = 'keyword_poster' | 'structured_ppt' | 'cinema_montage' | 'ip_photo_talk';

export interface TrackConfig {
  id: TrackId;
  name: string;
  tagline: string;
  heroSubtitle: string;
}

export interface VideoStyleConfig {
  id: StyleId;
  name: string;
  tierLabel: '基础' | '进阶';
  creditsPerMinute: number;
  minCreditsPerTask: number;
  requiresIpPhotos?: boolean;
  description: string;
  suitableFor: string;
  accentGradient: [string, string];
  recommended?: boolean;
}

export interface VoiceConfig {
  id: string;
  name: string;
  gender: 'female' | 'male';
  sceneTag: string;
  sampleText: string;
}

export interface PricingSku {
  id: string;
  title: string;
  badge?: string;
  amountFen: number;
  originalAmountFen?: number;
  creditsGrant: number;
  voiceSlotsGrant: number;
  grantTier: string;
  grantIpQuota: number;
  grantPersonaQuota: number;
  oncePerUser?: boolean;
  highlights: string[];
  estimatedMinutesNote: string;
}

export interface SeedBatchSummary {
  batchCode: string;
  title: string;
  maxCodes: number;
  creditsPerCode: number;
  totalGenerated: number;
  redeemedCount: number;
  remainingCount: number;
}

export interface UserProfile {
  id: number;
  openid: string;
  nickname: string;
  avatar_url: string;
  credits_balance: number;
  tier: string;
  ip_photo_quota: number;
  persona_quota: number;
  voice_clone_slots: number;
  entry_pack_purchased: number;
  created_at: string;
}

export interface ResourceCopyItem {
  id: string;
  trackId: TrackId;
  category: 'topic' | 'copywriting' | 'hook';
  title: string;
  tag: string;
  summary: string;
  content: string;
}

export interface RenderTask {
  id: string;
  track_id: string;
  style_id: StyleId;
  aspect_ratio: '9:16' | '16:9';
  title: string;
  script_text: string;
  voice_id: string;
  speech_rate: number;
  status: 'queued' | 'scripting' | 'rendering' | 'completed' | 'failed';
  progress: number;
  stage_label: string;
  estimated_seconds: number;
  frozen_credits: number;
  actual_seconds: number | null;
  actual_credits: number | null;
  refunded_credits: number;
  video_url: string;
  cover_url: string;
  publish_titles_json: string;
  error_message: string;
  created_at: string;
}

export interface BootstrapPayload {
  activeTrack: TrackId;
  tracks: TrackConfig[];
  styles: VideoStyleConfig[];
  voices: VoiceConfig[];
  pricingSkus: PricingSku[];
  seedBatch: SeedBatchSummary | null;
  newUserBonusCredits: number;
  stats: { recent7DaysVideos: number };
  complianceNotice: string;
}
