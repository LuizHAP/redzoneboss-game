/**
 * NFL Data Seeder
 *
 * Seeds the local test data: seasons, their team stats and the current season's
 * schedule. Stadiums, teams and players come from the reference data migration.
 */

import { sql } from 'drizzle-orm';

import { seasonsData, generateTeamStats } from './data/data';
import { seedCurrentSeasonSchedule } from './seedCurrentSeasonSchedule';

import { initDatabase, getDatabase } from '@/db/connection';
import { seasons, teamStats } from '@/db/schema/schema';

export interface SeederOptions {
  /** Clear existing data before seeding */
  clearExisting?: boolean;
  /** Verbose logging */
  verbose?: boolean;
}

export interface SeederResult {
  success: boolean;
  seasons: number;
  teamStats: number;
  games: number;
  errors: string[];
  duration: number;
}

/**
 * Log message if verbose mode is enabled
 */
function log(message: string, verbose: boolean): void {
  if (verbose) {
    console.log(`[Seeder] ${message}`);
  }
}

/**
 * Clear all existing data from tables (in correct order for FK constraints)
 */
export async function clearAllData(verbose = false): Promise<void> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  log('Clearing existing data...', verbose);

  // Delete in reverse order of dependencies
  const tables = ['plays', 'team_game_stats', 'player_stats', 'games', 'team_stats', 'seasons'];

  for (const table of tables) {
    await db.execute(sql.raw(`DELETE FROM ${table}`));
    log(`  Cleared ${table}`, verbose);
  }

  log('All data cleared', verbose);
}

/**
 * Seed seasons data
 */
export async function seedSeasons(verbose = false): Promise<number> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  log(`Seeding ${seasonsData.length} seasons...`, verbose);

  await db.insert(seasons).values(seasonsData).onConflictDoNothing();

  log(`Seasons seeded successfully`, verbose);
  return seasonsData.length;
}

/**
 * Seed team stats for all seasons
 */
export async function seedTeamStats(verbose = false): Promise<number> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  let totalStats = 0;

  for (const season of seasonsData) {
    const isCompleted = season.status === 'completed';
    const stats = generateTeamStats(season.id, isCompleted);

    log(`Seeding ${stats.length} team stats for ${season.name}...`, verbose);

    await db.insert(teamStats).values(stats).onConflictDoNothing();
    totalStats += stats.length;
  }

  log(`Team stats seeded successfully`, verbose);
  return totalStats;
}

/**
 * Seed the local test data
 */
export async function seedLocalFixtures(options: SeederOptions = {}): Promise<SeederResult> {
  const startTime = Date.now();
  const result: SeederResult = {
    success: false,
    seasons: 0,
    teamStats: 0,
    games: 0,
    errors: [],
    duration: 0,
  };

  try {
    // Initialize database
    log('Initializing database...', options.verbose ?? false);
    initDatabase();

    // Clear existing data if requested
    if (options.clearExisting) {
      await clearAllData(options.verbose);
    }

    // Seed in order of dependencies
    result.seasons = await seedSeasons(options.verbose);
    result.teamStats = await seedTeamStats(options.verbose);
    result.games = await seedCurrentSeasonSchedule();

    result.success = true;
    result.duration = Date.now() - startTime;

    log(`\nSeeding completed in ${result.duration}ms`, options.verbose ?? false);
    log(`  Seasons: ${result.seasons}`, options.verbose ?? false);
    log(`  Team Stats: ${result.teamStats}`, options.verbose ?? false);
    log(`  Current Season Games: ${result.games}`, options.verbose ?? false);
  } catch (error) {
    result.errors.push(error instanceof Error ? error.message : String(error));
    result.duration = Date.now() - startTime;
    console.error('[Seeder] Error:', error);
  }

  return result;
}

// Export for use in other modules
export {
  stadiumsData,
  teamsData,
  generateAllPlayers,
  seasonsData,
  generateTeamStats,
} from './data/data';
