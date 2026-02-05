/**
 * Worker utilities - Helper functions for managing game workers
 */

import type { BackgroundGameWorker, SimulationSpeed, TeamGameStats } from './types';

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
  week: number
): BackgroundGameWorker {
  const possession = Math.random() < 0.5 ? 'home' : 'away';

  return {
    gameId: id,
    intervalId: null as unknown as NodeJS.Timeout,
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
    homeStats: createInitialTeamStats(),
    awayStats: createInitialTeamStats(),
  };
}

export function getIntervalForSpeed(speed: SimulationSpeed): number {
  return { instant: 0, fast: 500, normal: 2000, slow: 4000 }[speed] ?? 2000;
}
