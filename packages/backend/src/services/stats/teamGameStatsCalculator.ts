import { isMadeFieldGoalResult, isPassPlayType, isRunPlayType } from './statsCalculators';

import type { NewTeamGameStats, Play } from '@/db/schema/schema';

export type TeamGameStatsTotals = Omit<
  NewTeamGameStats,
  'id' | 'gameId' | 'teamId' | 'createdAt' | 'updatedAt'
>;

function emptyTeamGameStatsTotals(): TeamGameStatsTotals {
  return {
    totalYards: 0,
    passingYards: 0,
    rushingYards: 0,
    passingTouchdowns: 0,
    rushingTouchdowns: 0,
    receivingTouchdowns: 0,
    returnTouchdowns: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    turnovers: 0,
    timeOfPossession: '00:00',
    firstDowns: 0,
    thirdDownConversions: 0,
    thirdDownAttempts: 0,
    penalties: 0,
    penaltyYards: 0,
    possessions: 0,
  };
}

/**
 * Aggregates per-team box score totals directly from the saved plays — the
 * same source LiveGameStatsService uses for player stats, so team and player
 * numbers can never drift apart. Fields the play log can't reliably derive
 * (first downs, third-down splits, time of possession, possessions) are
 * intentionally left at their schema defaults rather than
 * approximated from incomplete signals.
 */
export function computeTeamGameStatsFromPlays(
  allPlays: Play[],
  homeTeamId: string,
  awayTeamId: string
): { home: TeamGameStatsTotals; away: TeamGameStatsTotals } {
  const home = emptyTeamGameStatsTotals();
  const away = emptyTeamGameStatsTotals();

  for (const play of allPlays) {
    const stats = play.teamId === homeTeamId ? home : play.teamId === awayTeamId ? away : undefined;
    if (!stats) continue;

    const yardsGained = play.yardsGained || 0;
    const result = play.result || '';

    // A foul that cost yards was on the offense; one that gained yards, on the defense.
    if (result === 'penalty') {
      const penalized = yardsGained < 0 ? stats : stats === home ? away : home;
      penalized.penalties = (penalized.penalties ?? 0) + 1;
      penalized.penaltyYards = (penalized.penaltyYards ?? 0) + Math.abs(yardsGained);
      continue;
    }

    if (isPassPlayType(play.playType) && result !== 'sack') {
      stats.passingYards = (stats.passingYards ?? 0) + yardsGained;
      if (result === 'touchdown') {
        stats.passingTouchdowns = (stats.passingTouchdowns ?? 0) + 1;
        stats.receivingTouchdowns = (stats.receivingTouchdowns ?? 0) + 1;
      }
    }

    if (isRunPlayType(play.playType)) {
      stats.rushingYards = (stats.rushingYards ?? 0) + yardsGained;
      if (result === 'touchdown') {
        stats.rushingTouchdowns = (stats.rushingTouchdowns ?? 0) + 1;
      }
    }

    if (play.playType === 'field_goal') {
      stats.fieldGoalsAttempted = (stats.fieldGoalsAttempted ?? 0) + 1;
      if (isMadeFieldGoalResult(result)) {
        stats.fieldGoalsMade = (stats.fieldGoalsMade ?? 0) + 1;
      }
    }

    if (result === 'interception' || result === 'fumble') {
      stats.turnovers = (stats.turnovers ?? 0) + 1;
      // The play is saved under the offense; a takeaway returned for a score is the defense's.
      if (play.isScoring) {
        const defense = stats === home ? away : home;
        defense.returnTouchdowns = (defense.returnTouchdowns ?? 0) + 1;
      }
    }
  }

  home.totalYards = (home.passingYards ?? 0) + (home.rushingYards ?? 0);
  away.totalYards = (away.passingYards ?? 0) + (away.rushingYards ?? 0);

  return { home, away };
}
