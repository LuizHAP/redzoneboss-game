import { automaticLevel } from './automaticLevel';
import type { AggressivenessLevel } from './types';
import type { BackgroundGameWorker } from '../backgroundGameSimulation/types';

export function levelInForce(
  worker: BackgroundGameWorker,
  side: 'home' | 'away'
): AggressivenessLevel {
  const fixed = worker.coachLevels?.[side];
  if (fixed !== undefined) return fixed;
  const own = side === 'home' ? worker.homeScore : worker.awayScore;
  const other = side === 'home' ? worker.awayScore : worker.homeScore;
  return automaticLevel({
    roster: side === 'home' ? worker.sharedHomeRoster : worker.sharedAwayRoster,
    scoreDiff: own - other,
    quarter: worker.quarter,
    timeRemaining: worker.timeRemaining,
  });
}
