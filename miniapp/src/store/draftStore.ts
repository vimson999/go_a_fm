import type { StyleId, TrackId } from '../types/domain';

interface DraftState {
  activeTrack: TrackId;
  pendingScript: string;
  pendingStyleId: StyleId;
  pendingMode: 'paste' | 'rewrite';
}

const state: DraftState = {
  activeTrack: 'edu',
  pendingScript: '',
  pendingStyleId: 'keyword_poster',
  pendingMode: 'paste',
};

export const draftStore = {
  getState(): DraftState {
    return { ...state };
  },
  setTrack(trackId: TrackId) {
    state.activeTrack = trackId;
  },
  prepareCreate(opts: { script?: string; styleId?: StyleId; mode?: 'paste' | 'rewrite' }) {
    if (opts.script !== undefined) state.pendingScript = opts.script;
    if (opts.styleId) state.pendingStyleId = opts.styleId;
    if (opts.mode) state.pendingMode = opts.mode;
  },
  consumePendingScript(): string {
    const text = state.pendingScript;
    state.pendingScript = '';
    return text;
  },
};
