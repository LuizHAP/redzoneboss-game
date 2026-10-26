/**
 * Worker utilities - Helper functions for managing game workers
 */

import { RandomGenerator } from '@endzone/engine/randomGenerator';

import { seedFromGameId } from './snapSeed/snapSeed';
import type { BackgroundGameWorker, TeamGameStats } from './types';

export function createInitialTeamStats(): TeamGameStats {
  return {
    totalYards: 0,
    passingYards: 0,
    rushingYards: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    turnovers: 0,
    firstDowns: 0,
    thirdDownConversions: 0,
    thirdDownAttempts: 0,
    penalties: 0,
    penaltyYards: 0,
    timeOfPossessionSeconds: 0,
    possessions: 0,
  };
}

export function createWorker(
  id: string,
  homeId: string,
  awayId: string,
  seasonId: string,
  week: number,
  isPostseason = false
): BackgroundGameWorker {
  const rng = new RandomGenerator(seedFromGameId(id));
  const possession = rng.rollSuccess(0.5) ? 'home' : 'away';

  return {
    gameId: id,
    intervalId: null,
    rng,
    homeTeamId: homeId,
    awayTeamId: awayId,
    seasonId,
    week,
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: 900,
    down: 1,
    distance: 10,
    yardLine: possession === 'away' ? 80 : 20,
    possession,
    isCompleted: false,
    playCount: 0,
    lastUpdate: new Date(),
    playersWithStats: new Set<string>(),
    playerNames: new Map(),
    playerOVRs: new Map(),
    homeStats: createInitialTeamStats(),
    awayStats: createInitialTeamStats(),
    // Overtime tracking
    isOvertime: false,
    isPostseason,
    overtimeNumber: 0,
    homeTeamHasPossessedInOT: false,
    awayTeamHasPossessedInOT: false,
    // Overtime state will be initialized when overtime starts
    overtimeState: undefined,
    overtimeConfig: undefined,
  };
}
