import { levelInForce } from './levelInForce';
import type { GameLevelsView, TeamLevelView } from './types';
import type { BackgroundGameWorker } from '../backgroundGameSimulation/types';

function teamView(worker: BackgroundGameWorker, side: 'home' | 'away'): TeamLevelView {
  return { level: levelInForce(worker, side), fixed: worker.coachLevels?.[side] !== undefined };
}

export function gameLevelsView(worker: BackgroundGameWorker): GameLevelsView {
  return { home: teamView(worker, 'home'), away: teamView(worker, 'away') };
}
