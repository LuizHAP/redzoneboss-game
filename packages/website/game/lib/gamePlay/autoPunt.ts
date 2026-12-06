import type { AggressivenessLevel } from '@endzone/league/services/teamAggressiveness/types';

/** The user's team punts on its own deep in its territory unless it is very short. */
export function shouldAutoPunt(
  yardsToGo: number,
  distance: number,
  level: AggressivenessLevel | undefined
): boolean {
  return level !== 'aggressive' && yardsToGo > 50 && distance > 2;
}
