import type {
  DownAndDistance,
  GameClock,
  OffensivePlayCall,
} from '@endzone/shared/types/simulation';

import type { PlayCall } from './playExecutionService';
import type { BackgroundGameWorker } from './types';

import { decideFourthDown } from '@/simulation/playGenerator/playCalling/fourthDown';
import { generateNormalPlay } from '@/simulation/playGenerator/playCalling/offenseStrategy';
import { generateRedZonePlay, isRedZone } from '@/simulation/playGenerator/playCalling/redZone';

/**
 * Calls a background game's play with the same strategy instantly simulated games use, by
 * down, distance, field position and score. Its end-of-game kneel and spike are left out:
 * they ignore which quarter it is, and the worker has no such plays.
 */
export function chooseBackgroundPlay(worker: BackgroundGameWorker): PlayCall {
  const downAndDistance: DownAndDistance = {
    down: worker.down as DownAndDistance['down'],
    distance: worker.distance,
    lineOfScrimmage: worker.yardLine,
    firstDownMarker: Math.min(100, worker.yardLine + worker.distance),
  };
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

  let call: OffensivePlayCall;
  if (worker.down === 4) {
    call = decideFourthDown(worker.rng, downAndDistance, clock, scoreDiff);
  } else if (isRedZone(worker.yardLine)) {
    call = generateRedZonePlay(worker.rng, downAndDistance);
  } else {
    call = generateNormalPlay(worker.rng, downAndDistance);
  }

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
