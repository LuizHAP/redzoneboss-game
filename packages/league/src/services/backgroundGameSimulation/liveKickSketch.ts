import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { PlaySketch } from '@endzone/shared/types/playSketch';

import { seedOf } from './snapSeed/snapSeed';
import type { BackgroundGameWorker, PlayResult } from './types';
import { SKETCH_SALT } from '../../domains/playSketch/sketchConstants';
import { sketchKick } from '../../domains/playSketch/sketchKick';
import type { KickInput } from '../../domains/playSketch/types';

function snapInput(
  worker: BackgroundGameWorker,
  playType: string,
  playResult: PlayResult
): KickInput | null {
  if (playType === 'punt') {
    const { kickYards, punt, nextYardLine } = playResult;
    if (kickYards === undefined || !punt || nextYardLine === undefined) return null;
    return {
      kind: 'punt',
      los: worker.yardLine,
      kickYards,
      returnYards: playResult.returnYards ?? 0,
      ...punt,
      receivingYardLine: nextYardLine,
      ...(playResult.playerId === undefined ? {} : { punterId: playResult.playerId }),
    };
  }
  const outcome = playResult.sharedOutcome;
  if (playType !== 'field_goal' || !outcome || outcome.result === 'penalty') return null;
  return {
    kind: 'field_goal',
    los: worker.yardLine,
    result:
      outcome.result === 'field_goal_good'
        ? 'good'
        : outcome.result === 'field_goal_blocked'
          ? 'blocked'
          : 'miss',
    ...(outcome.missSide === undefined ? {} : { missSide: outcome.missSide }),
    ...(outcome.primaryPlayerId === undefined ? {} : { kickerId: outcome.primaryPlayerId }),
  };
}

/**
 * The live snap's punt or field goal laid out for the field, from the worker's state before the
 * snap. Its own generator means drawing it never moves a roll the game makes.
 */
export function liveKickSnapSketch(
  worker: BackgroundGameWorker,
  playType: string,
  playResult: PlayResult
): PlaySketch | null {
  const home = worker.sharedHomeRoster;
  const away = worker.sharedAwayRoster;
  const input = snapInput(worker, playType, playResult);
  if (!input || !home || !away) return null;
  const homeHasBall = worker.possession === 'home';
  return sketchKick(
    input,
    { kicking: homeHasBall ? home : away, receiving: homeHasBall ? away : home },
    createRandomGenerator((seedOf(worker.gameId, worker.playCount) ^ SKETCH_SALT) >>> 0)
  );
}
