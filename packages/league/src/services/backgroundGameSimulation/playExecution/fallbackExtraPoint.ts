import type { RandomGenerator } from '@endzone/engine/randomGenerator';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import type { Calibration } from '@endzone/shared/types/calibration';
import type { PlayOutcome } from '@endzone/shared/types/simulation';

/**
 * An extra point at the league's rate, for a game whose rosters aren't wired: the roll that decides
 * it also gives a miss its side, as the kicker's extra point does.
 */
export function fallbackExtraPoint(
  rng: RandomGenerator,
  scoring: Calibration['NFL_SCORING'] = DEFAULT_CALIBRATION.NFL_SCORING
): {
  good: boolean;
  missSide?: PlayOutcome['missSide'];
} {
  const rate = scoring.EXTRA_POINT_SUCCESS_RATE;
  const roll = rng.next();
  if (roll < rate) return { good: true };
  return { good: false, missSide: roll < rate + (1 - rate) / 2 ? 'left' : 'right' };
}
