import type { ReplaySize } from './replayGeometry';

// 10 px a yard: the size the replay draws at before the field has a layout
export const REPLAY_FALLBACK_SIZE: ReplaySize = { width: 1200, height: 260 };
const PHONE_WIDTH = 560;

/** 1, or 0.75 on a phone */
export function replayScaleOf(size: ReplaySize): number {
  return size.width < PHONE_WIDTH ? 0.75 : 1;
}
