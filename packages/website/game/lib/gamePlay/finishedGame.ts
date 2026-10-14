import type {
  GameClock,
  SimulationGameState,
  TeamSimulationStats,
} from '@endzone/shared/types/simulation';

import { buildInitialTeamStats } from './engineActions';
import type { FinishedGame, FinishedGameBoxScoreTeam, TeamInfo } from './types';

/** A game already over, as its summary shows it: the stored score and box score, nothing made up. */
export function finishedGameState(
  gameId: string,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  finished: FinishedGame
): {
  gameState: SimulationGameState;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
} {
  const { boxScore } = finished;
  return {
    gameState: {
      gameId,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      phase: 'game_over',
      clock: {
        quarter: Math.min(Math.max(finished.quarter, 1), 5) as GameClock['quarter'],
        timeRemaining: 0,
        playClockRemaining: 0,
        isRunning: false,
      },
      // The score by quarter isn't stored: the scoreboard leaves out a row that doesn't add up
      score: {
        home: finished.homeScore,
        away: finished.awayScore,
        homeByQuarter: [0, 0, 0, 0, 0],
        awayByQuarter: [0, 0, 0, 0, 0],
      },
      possession: null,
      downAndDistance: null,
      isKickoff: false,
      receivingTeamId: null,
      homeTimeouts: 0,
      awayTimeouts: 0,
      homeChallenges: 0,
      awayChallenges: 0,
    },
    homeTeamStats: boxScore && teamStatsFromBoxScore(homeTeam.id, gameId, boxScore.home),
    awayTeamStats: boxScore && teamStatsFromBoxScore(awayTeam.id, gameId, boxScore.away),
  };
}

export function teamStatsFromBoxScore(
  teamId: string,
  gameId: string,
  box: FinishedGameBoxScoreTeam
): TeamSimulationStats {
  return {
    ...buildInitialTeamStats(teamId, gameId),
    totalYards: box.totalYards,
    passingYards: box.passingYards,
    rushingYards: box.rushingYards,
    turnovers: box.turnovers,
    firstDowns: box.firstDowns,
    fieldGoalsMade: box.fieldGoalsMade,
    fieldGoalAttempts: box.fieldGoalsAttempted,
    possessions: box.possessions,
    punts: box.punts,
  };
}
