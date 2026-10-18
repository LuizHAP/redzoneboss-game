import { seasons } from '@endzone/database/schema/seasons';
import type { NewSeason } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, afterEach, describe, expect, it } from 'vitest';

import { DrizzleSeasonRepository } from './drizzleSeasonRepository';

describe('DrizzleSeasonRepository', () => {
  let repository: DrizzleSeasonRepository;
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false });
    repository = new DrizzleSeasonRepository(db);
  });

  afterEach(async () => {
    // Clean up tables between tests
    await db.delete(seasons);
  });

  describe('findById', () => {
    it('should return season when found', async () => {
      const seasonData: NewSeason = {
        id: 'season-2024',
        year: 2024,
        name: '2024 NFL Season',
        status: 'regular',
      };

      await db.insert(seasons).values(seasonData);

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
      await db.insert(seasons).values([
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
      ]);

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
      await db.insert(seasons).values({
        id: 'season-2024',
        year: 2024,
        name: '2024 NFL Season',
        status: 'regular',
        currentWeek: 1,
      });

      await repository.updateCurrentWeek('season-2024', 5);

      const season = await repository.findById('season-2024');
      expect(season?.currentWeek).toBe(5);
    });

    it('should update updatedAt timestamp', async () => {
      await db.insert(seasons).values({
        id: 'season-2024',
        year: 2024,
        name: '2024 NFL Season',
        status: 'regular',
        currentWeek: 1,
        updatedAt: '2024-01-01T00:00:00.000Z',
      });

      await repository.updateCurrentWeek('season-2024', 2);

      const season = await repository.findById('season-2024');
      expect(season?.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    });
  });
});
