import type { WatchedScore } from '@endzone/league/services/watchGame/types';

import type { RoundSpeed } from './types';

export const TICK_MS = 500;

// 20 game seconds every half second plays regulation in 90 s. A Wild Card round scores in up to
// ~26 ticks with a touchdown and ~24 with a field goal, so these holds keep it under 150 s.
const GAME_SECONDS_PER_TICK = 20;
const TOUCHDOWN_HOLD_MS = 1_200;
const FIELD_GOAL_HOLD_MS = 600;

export function stepOf(speed: RoundSpeed): number {
  return Math.floor(GAME_SECONDS_PER_TICK * speed);
}

/** The pause after a tick, so its scores can be read before the next ones come. */
export function holdAfter(scoring: WatchedScore[]): number {
  if (scoring.some((score) => score.kind === 'touchdown')) return TOUCHDOWN_HOLD_MS;
  return scoring.length > 0 ? FIELD_GOAL_HOLD_MS : 0;
}
