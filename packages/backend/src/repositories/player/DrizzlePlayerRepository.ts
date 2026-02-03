import { eq } from 'drizzle-orm';

import type { IPlayerRepository } from './IPlayerRepository';

import type { Player } from '@/db/schema/players';
import { players } from '@/db/schema/players';

// Import the Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

/**
 * Drizzle ORM implementation of IPlayerRepository.
 * Uses better-sqlite3 driver with Drizzle ORM.
 */
export class DrizzlePlayerRepository implements IPlayerRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Player | null> {
    const result = await this.db.select().from(players).where(eq(players.id, id)).limit(1);
    return result[0] ?? null;
  }

  async findByTeam(teamId: string): Promise<Player[]> {
    return await this.db.select().from(players).where(eq(players.teamId, teamId));
  }

  async findAll(): Promise<Player[]> {
    return await this.db.select().from(players);
  }

  async updateOvr(id: string, ovr: number): Promise<void> {
    await this.db
      .update(players)
      .set({
        overallRating: ovr,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(players.id, id));
  }
}
