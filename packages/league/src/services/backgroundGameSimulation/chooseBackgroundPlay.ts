import { goForItPlay } from '@endzone/engine/playGenerator/playCalling/fourthDown';
import { generateOffensivePlayCall } from '@endzone/engine/playGenerator/playCalling/playCalling';
import { isRedZone } from '@endzone/engine/playGenerator/playCalling/redZone';
import type {
  DownAndDistance,
  GameClock,
  OffensivePlayCall,
} from '@endzone/shared/types/simulation';

import type { PlayCall } from './playExecutionService';
import type { BackgroundGameWorker, PlayResult } from './types';
import { possessionTimeouts } from './workerTimeouts';
import { levelInForce } from '../teamAggressiveness/levelInForce';

function downAndDistanceOf(worker: BackgroundGameWorker): DownAndDistance {
  return {
    down: worker.down as DownAndDistance['down'],
    distance: worker.distance,
    lineOfScrimmage: worker.yardLine,
    firstDownMarker: Math.min(100, worker.yardLine + worker.distance),
  };
}

/**
 * Calls a background or live game's play with the same play caller instantly simulated games
 * use, by down, distance, field position, clock and score.
 */
export function chooseBackgroundPlay(worker: BackgroundGameWorker): OffensivePlayCall {
  const downAndDistance = downAndDistanceOf(worker);
  const clock: GameClock = {
    quarter: Math.min(worker.quarter, 5) as GameClock['quarter'],
    timeRemaining: worker.timeRemaining,
    playClockRemaining: 40,
    isRunning: worker.clockRunning ?? false,
  };
  const scoreDiff =
    worker.possession === 'home'
      ? worker.homeScore - worker.awayScore
      : worker.awayScore - worker.homeScore;

  const timeouts = possessionTimeouts(worker);
  if (worker.aggressivenessOff === true) {
    return generateOffensivePlayCall(
      worker.rng,
      downAndDistance,
      clock,
      scoreDiff,
      isRedZone(worker.yardLine),
      timeouts
    );
  }
  return generateOffensivePlayCall(
    worker.rng,
    downAndDistance,
    clock,
    scoreDiff,
    isRedZone(worker.yardLine),
    timeouts,
    worker.calibration,
    levelInForce(worker, worker.possession)
  );
}

/** The play a team runs when it has decided to go for it on 4th down. */
export function chooseConversionPlay(worker: BackgroundGameWorker): OffensivePlayCall {
  const downAndDistance = downAndDistanceOf(worker);
  if (worker.aggressivenessOff === true) return goForItPlay(worker.rng, downAndDistance);
  return goForItPlay(worker.rng, downAndDistance, levelInForce(worker, worker.possession));
}

/** The worker runs plays by type; a play it has none for is a run. */
export function toPlayCall(call: OffensivePlayCall): PlayCall {
  switch (call.type) {
    case 'run':
    case 'pass':
    case 'screen':
    case 'draw':
    case 'play_action':
    case 'qb_sneak':
    case 'kneel':
    case 'spike':
    case 'punt':
    case 'field_goal':
      return call.type;
    default:
      return 'run';
  }
}

/** A dropback the passer ran with is a run in the play-by-play and the box score, as in the NFL. */
export function recordedPlayType(playType: PlayCall, playResult: PlayResult): PlayCall {
  const scrambled = playResult.sharedOutcome?.playType === 'run';
  return scrambled && (playType === 'pass' || playType === 'play_action') ? 'run' : playType;
}
