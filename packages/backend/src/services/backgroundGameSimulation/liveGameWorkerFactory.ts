/**
 * Live Game Worker Factory - Creates BackgroundGameWorker from Game entity
 *
 * Extracted from LiveGameService to keep files under STYLE_GUIDE.md limits
 */

import type { BackgroundGameWorker } from './types';

import { games } from '@/db/schema/schema';
import { RandomGenerator } from '@/simulation/randomGenerator';

function seedFromGameId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Default team stats for new games
 */
const defaultTeamStats = {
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

/**
 * Parse time string (MM:SS) to seconds
 * @param timeStr - Time string in format "MM:SS"
 * @returns Time in seconds
 */
function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':').map(Number);
  const minutes = parts[0] ?? 0;
  const seconds = parts[1] ?? 0;
  return minutes * 60 + seconds;
}

/**
 * Create BackgroundGameWorker from Game entity
 * @param game - Game entity from database
 * @returns Background game worker for simulation
 */
export function createWorkerFromGame(game: typeof games.$inferSelect): BackgroundGameWorker {
  return {
    gameId: game.id,
    intervalId: null,
    rng: new RandomGenerator(seedFromGameId(game.id)),
    homeTeamId: game.homeTeamId,
    awayTeamId: game.awayTeamId,
    seasonId: game.seasonId,
    week: game.week,
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    quarter: game.quarter || 1,
    timeRemaining: parseTimeToSeconds(game.timeRemaining || '15:00'),
    down: 1,
    distance: 10,
    yardLine: 20,
    possession: 'home',
    isCompleted: game.status === 'completed',
    playCount: 0,
    lastUpdate: new Date(),
    playersWithStats: new Set<string>(),
    playerNames: new Map(),
    playerOVRs: new Map(),
    homeStats: { ...defaultTeamStats },
    awayStats: { ...defaultTeamStats },
    // Overtime tracking
    isOvertime: (game.quarter || 1) > 4, // If quarter > 4, already in overtime
    overtimeNumber: (game.quarter || 1) > 4 ? (game.quarter || 1) - 4 : 0,
    homeTeamHasPossessedInOT: false,
    awayTeamHasPossessedInOT: false,
    // Overtime state will be initialized when overtime starts
    overtimeState: undefined,
    overtimeConfig: undefined,
  };
}
