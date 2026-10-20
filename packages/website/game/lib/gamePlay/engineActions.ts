import type { TeamSimulationStats } from '@endzone/shared/types/simulation';

/**
 * Build the zeroed per-team stats object used at game start.
 *
 * Ported verbatim from `initializeGame`'s `initialHomeStats` literal.
 */
export function buildInitialTeamStats(teamId: string, gameId: string): TeamSimulationStats {
  return {
    teamId,
    gameId,
    totalPlays: 0,
    totalYards: 0,
    passingYards: 0,
    rushingYards: 0,
    passingAttempts: 0,
    passingCompletions: 0,
    passingTouchdowns: 0,
    rushingAttempts: 0,
    rushingTouchdowns: 0,
    receivingTouchdowns: 0,
    firstDowns: 0,
    thirdDownAttempts: 0,
    thirdDownConversions: 0,
    fourthDownAttempts: 0,
    fourthDownConversions: 0,
    redZoneAttempts: 0,
    redZoneTouchdowns: 0,
    redZoneFieldGoals: 0,
    turnovers: 0,
    penalties: 0,
    penaltyYards: 0,
    timeOfPossessionSeconds: 0,
    sacksAllowed: 0,
    sacksRecorded: 0,
    punts: 0,
    fieldGoalAttempts: 0,
    fieldGoalsMade: 0,
    possessions: 0,
    returnTouchdowns: 0,
  };
}
