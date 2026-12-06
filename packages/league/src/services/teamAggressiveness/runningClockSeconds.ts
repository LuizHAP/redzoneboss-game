import type { AggressivenessLevel } from './types';

const SHIFT_SECONDS: Record<AggressivenessLevel, number> = {
  aggressive: -5,
  balanced: 0,
  conservative: 5,
};

// The engine treats a play of 12 seconds or less as one that stopped the clock.
const FLOOR_SECONDS = 13;

export function runningClockSeconds(
  level: AggressivenessLevel | undefined,
  seconds: number,
  timeRemaining: number
): number {
  const shift = level === undefined ? 0 : SHIFT_SECONDS[level];
  if (shift < 0) return Math.max(seconds + shift, Math.min(seconds, FLOOR_SECONDS));
  return Math.min(seconds + shift, Math.max(seconds, timeRemaining));
}
