import { eq, and, or } from 'drizzle-orm';

import type { IGameRepository } from './IGameRepository';

import type { Game, NewGame } from '@/db/schema/games';
import { games } from '@/db/schema/games';

// Import the Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

/**
 * Drizzle ORM implementation of IGameRepository.
 * Uses better-sqlite3 driver with Drizzle ORM.
 */
export class DrizzleGameRepository implements IGameRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Game | null> {
    const result = await this.db.select().from(games).where(eq(games.id, id)).limit(1);
    return result[0] ?? null;
  }

  async findByWeek(week: number, seasonId: string): Promise<Game[]> {
    return await this.db
      .select()
      .from(games)
      .where(and(eq(games.week, week), eq(games.seasonId, seasonId)));
  }

  async create(game: NewGame): Promise<Game> {
    const result = await this.db.insert(games).values(game).returning();
    const firstResult = result[0];
    if (!firstResult) {
      throw new Error('Failed to create game: no result returned from database');
    }
    return firstResult;
  }

  async createMany(gamesData: NewGame[]): Promise<void> {
    // better-sqlite3 doesn't support async transactions
    // Insert games one by one (could be optimized with batch insert in future)
    for (const game of gamesData) {
      await this.db.insert(games).values(game).run();
    }
  }

  async updateScore(id: string, homeScore: number, awayScore: number): Promise<void> {
    await this.db
      .update(games)
      .set({
        homeScore,
        awayScore,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, id));
  }

  async updateStatus(
    id: string,
    status: 'scheduled' | 'in_progress' | 'completed' | 'postponed'
  ): Promise<void> {
    await this.db
      .update(games)
      .set({
        status,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, id));
  }

  async transaction<T>(
    callback: (tx: Parameters<Parameters<Database['transaction']>[0]>[0]) => Promise<T>
  ): Promise<T> {
    // Use Drizzle's transaction API
    // better-sqlite3 requires the callback to be synchronous
    // but we can still return the promise result
    return this.db.transaction((tx) => callback(tx as any));
  }

  async findHeadToHeadGames(teamId1: string, teamId2: string, seasonId: string): Promise<Game[]> {
    return await this.db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, seasonId),
          eq(games.status, 'completed'),
          or(
            and(eq(games.homeTeamId, teamId1), eq(games.awayTeamId, teamId2)),
            and(eq(games.homeTeamId, teamId2), eq(games.awayTeamId, teamId1))
          )
        )
      );
  }
}
