import type { RandomGenerator } from '@endzone/engine/randomGenerator';
import { NFL_SCORING } from '@endzone/shared/constants/nfl.constants';
import type { PlayOutcome } from '@endzone/shared/types/simulation';

/**
 * An extra point at the league's rate, for a game whose rosters aren't wired: the roll that decides
 * it also gives a miss its side, as the kicker's extra point does.
 */
export function fallbackExtraPoint(rng: RandomGenerator): {
  good: boolean;
  missSide?: PlayOutcome['missSide'];
} {
  const rate = NFL_SCORING.EXTRA_POINT_SUCCESS_RATE;
  const roll = rng.next();
  if (roll < rate) return { good: true };
  return { good: false, missSide: roll < rate + (1 - rate) / 2 ? 'left' : 'right' };
}
