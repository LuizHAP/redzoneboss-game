import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { PlaySketch } from '@endzone/shared/types/playSketch';

import { seedOf } from './snapSeed/snapSeed';
import type { BackgroundGameWorker, PlayResult } from './types';
import { SKETCH_SALT } from '../../domains/playSketch/sketchConstants';
import { sketchPlay } from '../../domains/playSketch/sketchPlay';

/**
 * The live snap laid out for the field, from the worker's state before the snap. Its own generator
 * means drawing it never moves a roll the game makes.
 */
export function liveSketch(
  worker: BackgroundGameWorker,
  playType: string,
  playResult: PlayResult
): PlaySketch | null {
  const outcome = playResult.sharedOutcome;
  const home = worker.sharedHomeRoster;
  const away = worker.sharedAwayRoster;
  if (!outcome || !home || !away) return null;
  const homeHasBall = worker.possession === 'home';
  return sketchPlay(
    {
      playType,
      outcome,
      los: worker.yardLine,
      down: worker.down,
      distance: worker.distance,
      offense: homeHasBall ? home : away,
      defense: homeHasBall ? away : home,
    },
    createRandomGenerator((seedOf(worker.gameId, worker.playCount) ^ SKETCH_SALT) >>> 0)
  );
}
