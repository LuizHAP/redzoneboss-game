/**
 * Slice 2 — live game state.
 *
 * Update frequency: every play (roughly 12-30 updates per minute depending on
 * simulation speed). Consumers are the score, clock, down/distance, team and
 * player stat panels, and the last play outcome.
 *
 * This slice is intentionally the "hot" one: it changes constantly, which is
 * precisely why the static, UI, and actions slices were split away from it.
 *
 * The value object reference is produced and memoized by
 * `gamePlayProvider.tsx`; this module only publishes it.
 */

import { createContextFactory } from './createContextFactory';
import type { GameLiveState } from './types';

export const [GameLiveStateProvider, useGameLiveState] =
  createContextFactory<GameLiveState>('GameLiveState');
