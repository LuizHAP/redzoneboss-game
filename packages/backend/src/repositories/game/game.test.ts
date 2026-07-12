import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzleGameRepository } from './drizzleGameRepository';

import { games } from '@/db/schema/games';
import type { NewGame } from '@/db/schema/games';
import { seasons } from '@/db/schema/seasons';
import { stadiums } from '@/db/schema/stadiums';
import { teams } from '@/db/schema/teams';

/**
 * Helper function to create in-memory test database
 */
function createTestDatabase() {
  const sqlite = new Database(':memory:');
  // Enable foreign keys
  sqlite.pragma('foreign_keys = ON');
  return { db: drizzle(sqlite), sqlite };
}

/**
 * Helper function to create schema for tests
 * This creates the minimal schema needed for game tests
 */
function createSchema(sqlite: Database.Database): void {
  // Create stadiums table
  sqlite.exec(`
    CREATE TABLE stadiums (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      surface_type TEXT NOT NULL,
      roof_type TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Create teams table
  sqlite.exec(`
    CREATE TABLE teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      abbreviation TEXT NOT NULL UNIQUE,
      conference TEXT NOT NULL,
      division TEXT NOT NULL,
      logo_url TEXT,
      primary_color TEXT NOT NULL,
      secondary_color TEXT NOT NULL,
      stadium_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (stadium_id) REFERENCES stadiums(id)
    );
  `);

  // Create seasons table
  sqlite.exec(`
    CREATE TABLE seasons (
      id TEXT PRIMARY KEY,
      year INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming',
      start_date TEXT,
      end_date TEXT,
      current_week INTEGER DEFAULT 0,
      total_weeks INTEGER NOT NULL DEFAULT 18,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Create games table
  sqlite.exec(`
    CREATE TABLE games (
      id TEXT PRIMARY KEY,
      home_team_id TEXT NOT NULL,
      away_team_id TEXT NOT NULL,
      stadium_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      week INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      home_score INTEGER NOT NULL DEFAULT 0,
      away_score INTEGER NOT NULL DEFAULT 0,
      quarter INTEGER NOT NULL DEFAULT 0,
      time_remaining TEXT DEFAULT '15:00',
      possession TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (home_team_id) REFERENCES teams(id),
      FOREIGN KEY (away_team_id) REFERENCES teams(id),
      FOREIGN KEY (stadium_id) REFERENCES stadiums(id),
      FOREIGN KEY (season_id) REFERENCES seasons(id),
      FOREIGN KEY (possession) REFERENCES teams(id)
    );
  `);
}

/**
 * Helper function to seed test data
 */
async function seedTestData(db: ReturnType<typeof drizzle>): Promise<{
  stadiumId: string;
  homeTeamId: string;
  awayTeamId: string;
  seasonId: string;
}> {
  const stadiumId = 'stadium-1';
  const homeTeamId = 'team-home';
  const awayTeamId = 'team-away';
  const seasonId = 'season-2024';

  // Insert stadium
  await db
    .insert(stadiums)
    .values({
      id: stadiumId,
      name: 'Test Stadium',
      city: 'Test City',
      state: 'TS',
      capacity: 50000,
      surfaceType: 'grass',
      roofType: 'open',
    })
    .run();

  // Insert teams
  await db
    .insert(teams)
    .values([
      {
        id: homeTeamId,
        name: 'Home Team',
        city: 'Home City',
        abbreviation: 'HOM',
        conference: 'AFC',
        division: 'East',
        primaryColor: '#FF0000',
        secondaryColor: '#0000FF',
        stadiumId,
      },
      {
        id: awayTeamId,
        name: 'Away Team',
        city: 'Away City',
        abbreviation: 'AWY',
        conference: 'AFC',
        division: 'East',
        primaryColor: '#00FF00',
        secondaryColor: '#0000FF',
        stadiumId,
      },
    ])
    .run();

  // Insert season
  await db
    .insert(seasons)
    .values({
      id: seasonId,
      year: 2024,
      name: '2024 Season',
      status: 'regular',
    })
    .run();

  return { stadiumId, homeTeamId, awayTeamId, seasonId };
}

describe('DrizzleGameRepository', () => {
  let repository: DrizzleGameRepository;
  let db: ReturnType<typeof drizzle>;
  let sqlite: Database.Database;

  beforeAll(() => {
    const setup = createTestDatabase();
    db = setup.db;
    sqlite = setup.sqlite;
    createSchema(sqlite);
    repository = new DrizzleGameRepository(db);
  });

  afterEach(() => {
    // Clean up tables between tests
    sqlite.exec('DELETE FROM games;');
    sqlite.exec('DELETE FROM teams;');
    sqlite.exec('DELETE FROM seasons;');
    sqlite.exec('DELETE FROM stadiums;');
  });

  describe('findById', () => {
    it('should return game when found', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      const gameData: NewGame = {
        id: 'game-1',
        homeTeamId,
        awayTeamId,
        stadiumId,
        seasonId,
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
      };

      await db.insert(games).values(gameData).run();

      const result = await repository.findById('game-1');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('game-1');
      expect(result?.homeTeamId).toBe(homeTeamId);
      expect(result?.awayTeamId).toBe(awayTeamId);
    });

    it('should return null when game not found', async () => {
      const result = await repository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByWeek', () => {
    it('should return games for specific week and season', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      // Insert games for week 1
      await db
        .insert(games)
        .values([
          {
            id: 'game-1',
            homeTeamId,
            awayTeamId,
            stadiumId,
            seasonId,
            scheduledDate: '2024-09-08',
            week: 1,
            status: 'scheduled',
          },
          {
            id: 'game-2',
            homeTeamId: awayTeamId,
            awayTeamId: homeTeamId,
            stadiumId,
            seasonId,
            scheduledDate: '2024-09-08',
            week: 1,
            status: 'scheduled',
          },
          {
            id: 'game-3',
            homeTeamId,
            awayTeamId,
            stadiumId,
            seasonId,
            scheduledDate: '2024-09-15',
            week: 2,
            status: 'scheduled',
          },
        ])
        .run();

      const week1Games = await repository.findByWeek(1, seasonId);

      expect(week1Games).toHaveLength(2);
      expect(week1Games.every((g) => g.week === 1)).toBe(true);
    });

    it('should return empty array when no games for week', async () => {
      const { seasonId } = await seedTestData(db);

      const result = await repository.findByWeek(5, seasonId);
      expect(result).toHaveLength(0);
    });
  });

  describe('create', () => {
    it('should create a game and return it with id', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      const gameData: NewGame = {
        id: 'game-new',
        homeTeamId,
        awayTeamId,
        stadiumId,
        seasonId,
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
      };

      const result = await repository.create(gameData);

      expect(result.id).toBe('game-new');
      expect(result.homeTeamId).toBe(homeTeamId);
    });
  });

  describe('updateScore', () => {
    it('should update game score', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      await db
        .insert(games)
        .values({
          id: 'game-1',
          homeTeamId,
          awayTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-08',
          week: 1,
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
        })
        .run();

      await repository.updateScore('game-1', 24, 17);

      const game = await repository.findById('game-1');
      expect(game?.homeScore).toBe(24);
      expect(game?.awayScore).toBe(17);
    });
  });

  describe('updateStatus', () => {
    it('should update game status', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      await db
        .insert(games)
        .values({
          id: 'game-1',
          homeTeamId,
          awayTeamId,
          stadiumId,
          seasonId,
          scheduledDate: '2024-09-08',
          week: 1,
          status: 'scheduled',
        })
        .run();

      await repository.updateStatus('game-1', 'in_progress');

      const game = await repository.findById('game-1');
      expect(game?.status).toBe('in_progress');
    });
  });

  describe('transaction', () => {
    it('should execute operations in transaction', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      // For better-sqlite3 with Drizzle, we use the db.transaction method
      // The operations inside must be synchronous, but the transaction itself returns a promise
      await (db as any).transaction((tx: any) => {
        tx.insert(games)
          .values({
            id: 'game-tx',
            homeTeamId,
            awayTeamId,
            stadiumId,
            seasonId,
            scheduledDate: '2024-09-08',
            week: 1,
            status: 'scheduled',
          })
          .run();
      });

      const game = await repository.findById('game-tx');
      expect(game).not.toBeNull();
    });

    it('should rollback on error', async () => {
      const { stadiumId, homeTeamId, awayTeamId, seasonId } = await seedTestData(db);

      try {
        await (db as any).transaction((tx: any) => {
          tx.insert(games)
            .values({
              id: 'game-rollback',
              homeTeamId,
              awayTeamId,
              stadiumId,
              seasonId,
              scheduledDate: '2024-09-08',
              week: 1,
              status: 'scheduled',
            })
            .run();

          // Force rollback by throwing an error
          throw new Error('Intentional rollback');
        });
      } catch (error) {
        // Expected error
        expect((error as Error).message).toBe('Intentional rollback');
      }

      const game = await repository.findById('game-rollback');
      expect(game).toBeNull();
    });
  });
});
