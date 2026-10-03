/**
 * NFL Data Seeder
 *
 * This module provides utilities for seeding the database with NFL data
 * including stadiums, teams, players, seasons, and team stats.
 */

import {
  stadiumsData,
  teamsData,
  generateAllPlayers,
  seasonsData,
  generateTeamStats,
} from './data/data';
import { seedCurrentSeasonSchedule } from './seedCurrentSeasonSchedule';

import { initDatabase, getDatabase, getSqlite } from '@/db/connection';
import { stadiums, teams, players, seasons, teamStats } from '@/db/schema/schema';

export interface SeederOptions {
  /** Path to the database file (optional, uses default if not provided) */
  dbPath?: string;
  /** Use in-memory database (useful for testing) */
  inMemory?: boolean;
  /** Clear existing data before seeding */
  clearExisting?: boolean;
  /** Verbose logging */
  verbose?: boolean;
}

export interface SeederResult {
  success: boolean;
  stadiums: number;
  teams: number;
  players: number;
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

  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('SQLite instance not available');
  }

  log('Clearing existing data...', verbose);

  // Delete in reverse order of dependencies
  const tables = [
    'plays',
    'team_game_stats',
    'player_stats',
    'games',
    'team_stats',
    'players',
    'teams',
    'stadiums',
    'seasons',
  ];

  for (const table of tables) {
    sqlite.exec(`DELETE FROM ${table}`);
    log(`  Cleared ${table}`, verbose);
  }

  log('All data cleared', verbose);
}

/**
 * Seed stadiums data
 */
export async function seedStadiums(verbose = false): Promise<number> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  log(`Seeding ${stadiumsData.length} stadiums...`, verbose);

  await db.insert(stadiums).values(stadiumsData).onConflictDoNothing();

  log(`Stadiums seeded successfully`, verbose);
  return stadiumsData.length;
}

/**
 * Seed teams data
 */
export async function seedTeams(verbose = false): Promise<number> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  log(`Seeding ${teamsData.length} teams...`, verbose);

  await db.insert(teams).values(teamsData).onConflictDoNothing();

  log(`Teams seeded successfully`, verbose);
  return teamsData.length;
}

/**
 * Seed players data
 */
export async function seedPlayers(verbose = false): Promise<number> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  const playersData = generateAllPlayers();
  log(`Seeding ${playersData.length} players...`, verbose);

  // Insert in batches to avoid SQLite limits
  const batchSize = 100;
  for (let i = 0; i < playersData.length; i += batchSize) {
    const batch = playersData.slice(i, i + batchSize);
    await db.insert(players).values(batch).onConflictDoNothing();
    log(`  Inserted players ${i + 1} - ${Math.min(i + batchSize, playersData.length)}`, verbose);
  }

  log(`Players seeded successfully`, verbose);
  return playersData.length;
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
 * Run all seeders
 */
export async function seedAll(options: SeederOptions = {}): Promise<SeederResult> {
  const startTime = Date.now();
  const result: SeederResult = {
    success: false,
    stadiums: 0,
    teams: 0,
    players: 0,
    seasons: 0,
    teamStats: 0,
    games: 0,
    errors: [],
    duration: 0,
  };

  try {
    // Initialize database
    log('Initializing database...', options.verbose ?? false);
    initDatabase({
      ...(options.dbPath !== undefined && { dbPath: options.dbPath }),
      ...(options.inMemory !== undefined && { inMemory: options.inMemory }),
    });

    // Clear existing data if requested
    if (options.clearExisting) {
      await clearAllData(options.verbose);
    }

    // Seed in order of dependencies
    result.stadiums = await seedStadiums(options.verbose);
    result.teams = await seedTeams(options.verbose);
    result.players = await seedPlayers(options.verbose);
    result.seasons = await seedSeasons(options.verbose);
    result.teamStats = await seedTeamStats(options.verbose);
    result.games = await seedCurrentSeasonSchedule();

    result.success = true;
    result.duration = Date.now() - startTime;

    log(`\nSeeding completed in ${result.duration}ms`, options.verbose ?? false);
    log(`  Stadiums: ${result.stadiums}`, options.verbose ?? false);
    log(`  Teams: ${result.teams}`, options.verbose ?? false);
    log(`  Players: ${result.players}`, options.verbose ?? false);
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

/**
 * Verify seeded data counts
 */
export async function verifySeedData(): Promise<{
  stadiums: number;
  teams: number;
  players: number;
  seasons: number;
  teamStats: number;
}> {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  const counts = {
    stadiums: sqlite.prepare('SELECT COUNT(*) as count FROM stadiums').get() as { count: number },
    teams: sqlite.prepare('SELECT COUNT(*) as count FROM teams').get() as { count: number },
    players: sqlite.prepare('SELECT COUNT(*) as count FROM players').get() as { count: number },
    seasons: sqlite.prepare('SELECT COUNT(*) as count FROM seasons').get() as { count: number },
    teamStats: sqlite.prepare('SELECT COUNT(*) as count FROM team_stats').get() as {
      count: number;
    },
  };

  return {
    stadiums: counts.stadiums.count,
    teams: counts.teams.count,
    players: counts.players.count,
    seasons: counts.seasons.count,
    teamStats: counts.teamStats.count,
  };
}

// Export for use in other modules
export {
  stadiumsData,
  teamsData,
  generateAllPlayers,
  seasonsData,
  generateTeamStats,
} from './data/data';
