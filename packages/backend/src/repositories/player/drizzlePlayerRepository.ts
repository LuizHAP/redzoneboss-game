import { eq, sql, ne, and } from 'drizzle-orm';

import type { IPlayerRepository } from './iPlayerRepository';

import type { Player } from '@/db/schema/players';
import { players } from '@/db/schema/players';

// Import the Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

// Type for player status
type PlayerStatus =
  | 'active'
  | 'inactive'
  | 'injured_reserve'
  | 'practice_squad'
  | 'free_agent'
  | 'suspended';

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

  async findByTeamId(teamId: string): Promise<Player[]> {
    return await this.findByTeam(teamId);
  }

  async findByTeamIdAndStatus(teamId: string, status: string): Promise<Player[]> {
    return await this.db
      .select()
      .from(players)
      .where(and(eq(players.teamId, teamId), eq(players.status, status as PlayerStatus)))
      .orderBy(players.position, players.depthChartPosition);
  }

  async findByTeamIdOrderBySalary(teamId: string): Promise<Player[]> {
    return await this.db
      .select()
      .from(players)
      .where(eq(players.teamId, teamId))
      .orderBy(sql`${players.salary} DESC`);
  }

  async findFreeAgents(position?: string): Promise<Player[]> {
    const query = this.db
      .select()
      .from(players)
      .where(sql`${players.teamId} IS NULL OR ${players.status} = 'free_agent'`);

    const freeAgents = await query.orderBy(players.overallRating);

    // Filter by position if specified
    if (position) {
      return freeAgents.filter((p) => p.position.toLowerCase() === position.toLowerCase());
    }

    return freeAgents;
  }

  async countByTeamIdAndStatusExcluding(
    teamId: string,
    status: string,
    excludePlayerId: string
  ): Promise<number> {
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(players)
      .where(
        and(
          eq(players.teamId, teamId),
          eq(players.status, status as PlayerStatus),
          ne(players.id, excludePlayerId)
        )
      );

    return result[0]?.count || 0;
  }

  async update(id: string, data: Partial<Player>): Promise<Player> {
    await this.db
      .update(players)
      .set({
        ...data,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(players.id, id));

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Player ${id} not found after update`);
    }
    return updated;
  }

  async updateByTeamId(teamId: string, data: Partial<Player>): Promise<number> {
    const result = await this.db
      .update(players)
      .set({
        ...data,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(players.teamId, teamId));

    return result.changes;
  }
}
