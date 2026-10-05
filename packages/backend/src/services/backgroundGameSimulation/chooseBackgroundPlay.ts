import type {
  DownAndDistance,
  GameClock,
  OffensivePlayCall,
} from '@endzone/shared/types/simulation';

import type { PlayCall } from './playExecutionService';
import type { BackgroundGameWorker } from './types';

import { decideFourthDown, goForItPlay } from '@/simulation/playGenerator/playCalling/fourthDown';
import { generateNormalPlay } from '@/simulation/playGenerator/playCalling/offenseStrategy';
import { generateRedZonePlay, isRedZone } from '@/simulation/playGenerator/playCalling/redZone';

function downAndDistanceOf(worker: BackgroundGameWorker): DownAndDistance {
  return {
    down: worker.down as DownAndDistance['down'],
    distance: worker.distance,
    lineOfScrimmage: worker.yardLine,
    firstDownMarker: Math.min(100, worker.yardLine + worker.distance),
  };
}

/**
 * Calls a background or live game's play with the same strategy instantly simulated games use,
 * by down, distance, field position and score. Its end-of-game kneel and spike are left out:
 * they ignore which quarter it is, and the worker has no such plays.
 */
export function chooseBackgroundPlay(worker: BackgroundGameWorker): OffensivePlayCall {
  const downAndDistance = downAndDistanceOf(worker);
  const clock: GameClock = {
    quarter: Math.min(worker.quarter, 5) as GameClock['quarter'],
    timeRemaining: worker.timeRemaining,
    playClockRemaining: 40,
    isRunning: false,
  };
  const scoreDiff =
    worker.possession === 'home'
      ? worker.homeScore - worker.awayScore
      : worker.awayScore - worker.homeScore;

  if (worker.down === 4) return decideFourthDown(worker.rng, downAndDistance, clock, scoreDiff);
  if (isRedZone(worker.yardLine)) return generateRedZonePlay(worker.rng, downAndDistance);
  return generateNormalPlay(worker.rng, downAndDistance);
}

/** The play a team runs when it has decided to go for it on 4th down. */
export function chooseConversionPlay(worker: BackgroundGameWorker): OffensivePlayCall {
  return goForItPlay(worker.rng, downAndDistanceOf(worker));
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
    case 'punt':
    case 'field_goal':
      return call.type;
    default:
      return 'run';
  }
}
