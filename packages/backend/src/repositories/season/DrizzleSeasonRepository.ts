import { eq } from 'drizzle-orm';

import type { ISeasonRepository } from './ISeasonRepository';

import type { Season, NewSeason } from '@/db/schema/seasons';
import { seasons } from '@/db/schema/seasons';

// Import the Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

/**
 * Drizzle ORM implementation of ISeasonRepository.
 * Uses better-sqlite3 driver with Drizzle ORM.
 */
export class DrizzleSeasonRepository implements ISeasonRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Season | null> {
    const result = await this.db.select().from(seasons).where(eq(seasons.id, id)).limit(1);
    return result[0] ?? null;
  }

  async findByYear(year: number): Promise<Season | null> {
    const result = await this.db.select().from(seasons).where(eq(seasons.year, year)).limit(1);
    return result[0] ?? null;
  }

  async create(season: NewSeason): Promise<Season> {
    const result = await this.db.insert(seasons).values(season).returning();
    if (!result[0]) {
      throw new Error('Failed to create season: no result returned from database');
    }
    return result[0];
  }

  async updateCurrentWeek(seasonId: string, week: number): Promise<void> {
    await this.db
      .update(seasons)
      .set({
        currentWeek: week,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(seasons.id, seasonId));
  }
}
