import type { PlayerGameStats } from '@endzone/shared/types/simulation';

import type { StatType } from '../../../services/playerStatsTracker/types';

/**
 * Maps a single game's player stat line to season stat-column increments.
 *
 * Pure and deterministic. The single mapper both simulation paths use so the
 * instant/bulk path persists player stats exactly like the live path — moved
 * here from `SimulationService` where it was `toSeasonStatUpdates`. [GR-STATS-1]
 *
 * Zero values are skipped so they don't clutter the increment set.
 */
export function toPlayerSeasonUpdates(p: PlayerGameStats): Partial<Record<StatType, number>> {
  const updates: Partial<Record<StatType, number>> = {};
  const add = (key: StatType, value: number): void => {
    if (value) updates[key] = value;
  };

  add('passingYards', p.passingYards);
  add('passingTouchdowns', p.passingTouchdowns);
  add('interceptions', p.interceptions);
  add('completions', p.passCompletions);
  add('attempts', p.passAttempts);
  add('rushingYards', p.rushingYards);
  add('rushingTouchdowns', p.rushingTouchdowns);
  add('carries', p.rushAttempts);
  add('receivingYards', p.receivingYards);
  add('receivingTouchdowns', p.receivingTouchdowns);
  add('receptions', p.receptions);
  add('targets', p.targets);
  add('tackles', p.tackles);
  add('sacks', p.sacksRecorded);
  add('forcedFumbles', p.forcedFumbles);
  add('defensiveInterceptions', p.interceptionsCaught);
  add('fieldGoalsMade', p.fieldGoalsMade);
  add('fieldGoalsAttempted', p.fieldGoalsAttempted);
  add('extraPointsMade', p.extraPointsMade);
  add('extraPointsAttempted', p.extraPointsAttempted);
  add('punts', p.punts);
  add('puntYards', p.puntYards);

  return updates;
}
