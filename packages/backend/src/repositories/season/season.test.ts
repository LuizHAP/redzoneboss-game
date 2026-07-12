import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzleSeasonRepository } from './drizzleSeasonRepository';

import { seasons } from '@/db/schema/seasons';
import type { NewSeason } from '@/db/schema/seasons';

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
}

describe('DrizzleSeasonRepository', () => {
  let repository: DrizzleSeasonRepository;
  let db: ReturnType<typeof drizzle>;
  let sqlite: Database.Database;

  beforeAll(() => {
    const setup = createTestDatabase();
    db = setup.db;
    sqlite = setup.sqlite;
    createSchema(sqlite);
    repository = new DrizzleSeasonRepository(db);
  });

  afterEach(() => {
    // Clean up tables between tests
    sqlite.exec('DELETE FROM seasons;');
  });

  describe('findById', () => {
    it('should return season when found', async () => {
      const seasonData: NewSeason = {
        id: 'season-2024',
        year: 2024,
        name: '2024 NFL Season',
        status: 'regular',
      };

      await db.insert(seasons).values(seasonData).run();

      const result = await repository.findById('season-2024');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('season-2024');
      expect(result?.year).toBe(2024);
      expect(result?.name).toBe('2024 NFL Season');
    });

    it('should return null when season not found', async () => {
      const result = await repository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByYear', () => {
    it('should return season for year', async () => {
      await db
        .insert(seasons)
        .values([
          {
            id: 'season-2024',
            year: 2024,
            name: '2024 NFL Season',
            status: 'regular',
          },
          {
            id: 'season-2023',
            year: 2023,
            name: '2023 NFL Season',
            status: 'completed',
          },
        ])
        .run();

      const result = await repository.findByYear(2024);

      expect(result).not.toBeNull();
      expect(result?.year).toBe(2024);
    });

    it('should return null when year not found', async () => {
      const result = await repository.findByYear(2025);
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a season and return it with id', async () => {
      const seasonData: NewSeason = {
        id: 'season-new',
        year: 2025,
        name: '2025 NFL Season',
        status: 'upcoming',
        totalWeeks: 18,
      };

      const result = await repository.create(seasonData);

      expect(result.id).toBe('season-new');
      expect(result.year).toBe(2025);
      expect(result.name).toBe('2025 NFL Season');
      expect(result.totalWeeks).toBe(18);
    });
  });

  describe('updateCurrentWeek', () => {
    it('should update current week for season', async () => {
      await db
        .insert(seasons)
        .values({
          id: 'season-2024',
          year: 2024,
          name: '2024 NFL Season',
          status: 'regular',
          currentWeek: 1,
        })
        .run();

      await repository.updateCurrentWeek('season-2024', 5);

      const season = await repository.findById('season-2024');
      expect(season?.currentWeek).toBe(5);
    });

    it('should update updatedAt timestamp', async () => {
      await db
        .insert(seasons)
        .values({
          id: 'season-2024',
          year: 2024,
          name: '2024 NFL Season',
          status: 'regular',
          currentWeek: 1,
          updatedAt: '2024-01-01T00:00:00.000Z',
        })
        .run();

      await repository.updateCurrentWeek('season-2024', 2);

      const season = await repository.findById('season-2024');
      expect(season?.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    });
  });
});
