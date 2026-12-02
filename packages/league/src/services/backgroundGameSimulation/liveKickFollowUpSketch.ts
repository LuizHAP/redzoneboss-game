import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { PlaySketch } from '@endzone/shared/types/playSketch';

import { seedOf } from './snapSeed/snapSeed';
import type { BackgroundGameWorker } from './types';
import { KICK_SALT } from '../../domains/playSketch/sketchConstants';
import { sketchKick } from '../../domains/playSketch/sketchKick';
import type { KickInput } from '../../domains/playSketch/types';

/**
 * A try or a kickoff the worker runs after the snap, laid out for the field. The follow-up's index
 * keeps the several of one request from rolling the same numbers; none reads the game's generator.
 */
export function liveKickFollowUpSketch(
  worker: BackgroundGameWorker,
  input: KickInput,
  teams: { kicking: 'home' | 'away'; receiving: 'home' | 'away' }
): PlaySketch | null {
  const rosters = { home: worker.sharedHomeRoster, away: worker.sharedAwayRoster };
  const kicking = rosters[teams.kicking];
  const receiving = rosters[teams.receiving];
  if (!kicking || !receiving) return null;
  const seed =
    seedOf(worker.gameId, worker.playCount) ^
    KICK_SALT ^
    Math.imul(worker.followUps?.length ?? 0, 0x9e3779b1);
  return sketchKick(input, { kicking, receiving }, createRandomGenerator(seed >>> 0));
}
