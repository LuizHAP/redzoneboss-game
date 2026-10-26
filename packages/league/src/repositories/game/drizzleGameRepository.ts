import type { Game, NewGame } from '@endzone/database/schema/games';
import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { eq, and, or, isNull } from 'drizzle-orm';

import type { IGameRepository } from './iGameRepository';

/**
 * Drizzle ORM implementation of IGameRepository.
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
    for (const game of gamesData) {
      await this.db.insert(games).values(game);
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
    return this.db.transaction(async (tx) => callback(tx));
  }

  async findHeadToHeadGames(teamId1: string, teamId2: string, seasonId: string): Promise<Game[]> {
    return await this.db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, seasonId),
          eq(games.status, 'completed'),
          isNull(games.playoffRound),
          or(
            and(eq(games.homeTeamId, teamId1), eq(games.awayTeamId, teamId2)),
            and(eq(games.homeTeamId, teamId2), eq(games.awayTeamId, teamId1))
          )
        )
      );
  }
}
