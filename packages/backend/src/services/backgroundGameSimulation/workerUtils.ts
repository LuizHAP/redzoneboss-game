/**
 * Worker utilities - Helper functions for managing game workers
 */

import type { BackgroundGameWorker, SimulationSpeed, TeamGameStats } from './types';

import { RandomGenerator } from '@/simulation/randomGenerator';

function seedFromGameId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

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
    overtimeNumber: 0,
    homeTeamHasPossessedInOT: false,
    awayTeamHasPossessedInOT: false,
    // Overtime state will be initialized when overtime starts
    overtimeState: undefined,
    overtimeConfig: undefined,
  };
}

export function getIntervalForSpeed(speed: SimulationSpeed): number {
  return { instant: 0, fast: 500, normal: 2000, slow: 4000 }[speed] ?? 2000;
}
