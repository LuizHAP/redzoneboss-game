import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzlePlayerRepository } from './drizzlePlayerRepository';

import { players } from '@/db/schema/players';
import type { NewPlayer } from '@/db/schema/players';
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
 */
function createSchema(sqlite: Database.Database): void {
  // Create stadiums table (needed by teams)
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

  // Create players table
  sqlite.exec(`
    CREATE TABLE players (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      position TEXT NOT NULL,
      team_id TEXT,
      number INTEGER NOT NULL,
      age INTEGER NOT NULL,
      height INTEGER NOT NULL,
      weight INTEGER NOT NULL,
      college TEXT NOT NULL,
      experience INTEGER NOT NULL DEFAULT 0,
      overall_rating INTEGER NOT NULL,
      salary REAL NOT NULL,
      contract_years INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      is_starter INTEGER NOT NULL DEFAULT 0,
      depth_chart_position INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (team_id) REFERENCES teams(id)
    );
  `);
}

/**
 * Helper function to seed test data
 */
async function seedTestData(db: ReturnType<typeof drizzle>): Promise<{
  teamId: string;
}> {
  const stadiumId = 'stadium-1';
  const teamId = 'team-1';

  // Insert stadium first (required by teams foreign key)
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

  // Insert team
  await db
    .insert(teams)
    .values({
      id: teamId,
      name: 'Test Team',
      city: 'Test City',
      abbreviation: 'TST',
      conference: 'AFC',
      division: 'East',
      primaryColor: '#FF0000',
      secondaryColor: '#0000FF',
      stadiumId,
    })
    .run();

  return { teamId };
}

describe('DrizzlePlayerRepository', () => {
  let repository: DrizzlePlayerRepository;
  let db: ReturnType<typeof drizzle>;
  let sqlite: Database.Database;

  beforeAll(() => {
    const setup = createTestDatabase();
    db = setup.db;
    sqlite = setup.sqlite;
    createSchema(sqlite);
    repository = new DrizzlePlayerRepository(db);
  });

  afterEach(() => {
    // Clean up tables between tests (in correct order due to foreign keys)
    sqlite.exec('DELETE FROM players;');
    sqlite.exec('DELETE FROM teams;');
    sqlite.exec('DELETE FROM stadiums;');
  });

  describe('findById', () => {
    it('should return player when found', async () => {
      const { teamId } = await seedTestData(db);

      const playerData: NewPlayer = {
        id: 'player-1',
        firstName: 'Tom',
        lastName: 'Brady',
        position: 'QB',
        teamId,
        number: 12,
        age: 45,
        height: 76,
        weight: 225,
        college: 'Michigan',
        experience: 23,
        overallRating: 95,
        salary: 30000000,
        contractYears: 1,
      };

      await db.insert(players).values(playerData).run();

      const result = await repository.findById('player-1');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('player-1');
      expect(result?.firstName).toBe('Tom');
      expect(result?.lastName).toBe('Brady');
    });

    it('should return null when player not found', async () => {
      const result = await repository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByTeam', () => {
    it('should return players for a team', async () => {
      const { teamId } = await seedTestData(db);

      await db
        .insert(players)
        .values([
          {
            id: 'player-1',
            firstName: 'Tom',
            lastName: 'Brady',
            position: 'QB',
            teamId,
            number: 12,
            age: 45,
            height: 76,
            weight: 225,
            college: 'Michigan',
            experience: 23,
            overallRating: 95,
            salary: 30000000,
            contractYears: 1,
          },
          {
            id: 'player-2',
            firstName: 'Rob',
            lastName: 'Gronkowski',
            position: 'TE',
            teamId,
            number: 87,
            age: 33,
            height: 78,
            weight: 265,
            college: 'Arizona',
            experience: 11,
            overallRating: 90,
            salary: 10000000,
            contractYears: 2,
          },
        ])
        .run();

      const result = await repository.findByTeam(teamId);

      expect(result).toHaveLength(2);
      expect(result.every((p) => p.teamId === teamId)).toBe(true);
    });

    it('should return empty array when team has no players', async () => {
      const { teamId } = await seedTestData(db);
      const result = await repository.findByTeam(teamId);
      expect(result).toHaveLength(0);
    });
  });

  describe('findAll', () => {
    it('should return all players', async () => {
      const { teamId } = await seedTestData(db);

      await db
        .insert(players)
        .values([
          {
            id: 'player-1',
            firstName: 'Tom',
            lastName: 'Brady',
            position: 'QB',
            teamId,
            number: 12,
            age: 45,
            height: 76,
            weight: 225,
            college: 'Michigan',
            experience: 23,
            overallRating: 95,
            salary: 30000000,
            contractYears: 1,
          },
          {
            id: 'player-2',
            firstName: 'Rob',
            lastName: 'Gronkowski',
            position: 'TE',
            teamId,
            number: 87,
            age: 33,
            height: 78,
            weight: 265,
            college: 'Arizona',
            experience: 11,
            overallRating: 90,
            salary: 10000000,
            contractYears: 2,
          },
        ])
        .run();

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
    });

    it('should return empty array when no players', async () => {
      const result = await repository.findAll();
      expect(result).toHaveLength(0);
    });
  });

  describe('updateOvr', () => {
    it('should update player overall rating', async () => {
      const { teamId } = await seedTestData(db);

      await db
        .insert(players)
        .values({
          id: 'player-1',
          firstName: 'Tom',
          lastName: 'Brady',
          position: 'QB',
          teamId,
          number: 12,
          age: 45,
          height: 76,
          weight: 225,
          college: 'Michigan',
          experience: 23,
          overallRating: 95,
          salary: 30000000,
          contractYears: 1,
        })
        .run();

      await repository.updateOvr('player-1', 97);

      const player = await repository.findById('player-1');
      expect(player?.overallRating).toBe(97);
    });

    it('should update updatedAt timestamp', async () => {
      const { teamId } = await seedTestData(db);

      await db
        .insert(players)
        .values({
          id: 'player-1',
          firstName: 'Tom',
          lastName: 'Brady',
          position: 'QB',
          teamId,
          number: 12,
          age: 45,
          height: 76,
          weight: 225,
          college: 'Michigan',
          experience: 23,
          overallRating: 95,
          salary: 30000000,
          contractYears: 1,
          updatedAt: '2024-01-01T00:00:00.000Z',
        })
        .run();

      await repository.updateOvr('player-1', 96);

      const player = await repository.findById('player-1');
      expect(player?.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    });
  });
});
