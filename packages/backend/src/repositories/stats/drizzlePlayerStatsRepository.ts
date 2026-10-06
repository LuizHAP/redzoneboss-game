import { eq, and, desc, sql } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

import { playerStats, players, type PlayerStats, type NewPlayerStats } from '@/db/schema/schema';
import { IPlayerStatsRepository } from '@/repositories/stats/iPlayerStatsRepository';

// Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

/**
 * Drizzle implementation of player stats repository
 *
 * Uses Drizzle ORM for data access. Eliminates direct database queries from controllers (REQ-010).
 */
export class DrizzlePlayerStatsRepository implements IPlayerStatsRepository {
  constructor(private readonly db: Database) {}

  async findById(playerId: string, seasonId: string): Promise<PlayerStats | null> {
    const results = await this.db
      .select()
      .from(playerStats)
      .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)))
      .limit(1);

    return results[0] ?? null;
  }

  async findByPlayerAndSeason(playerId: string, seasonId: string): Promise<PlayerStats | null> {
    return this.findById(playerId, seasonId);
  }

  async findByTeamAndSeason(teamId: string, seasonId: string): Promise<PlayerStats[]> {
    return this.db
      .select()
      .from(playerStats)
      .innerJoin(players, eq(playerStats.playerId, players.id))
      .where(and(eq(players.teamId, teamId), eq(playerStats.seasonId, seasonId)))
      .then((rows) => rows.map((r) => r.player_stats));
  }

  async findBySeason(seasonId: string): Promise<PlayerStats[]> {
    return this.db.select().from(playerStats).where(eq(playerStats.seasonId, seasonId));
  }

  async findLeaders(seasonId: string, statType: string, limit: number): Promise<PlayerStats[]> {
    // Map stat type to actual column
    const statColumnMap: Record<string, SQLiteColumn> = {
      passingYards: playerStats.passingYards,
      rushingYards: playerStats.rushingYards,
      receivingYards: playerStats.receivingYards,
      passingTouchdowns: playerStats.passingTouchdowns,
      rushingTouchdowns: playerStats.rushingTouchdowns,
      receivingTouchdowns: playerStats.receivingTouchdowns,
      tackles: playerStats.tackles,
      sacks: playerStats.sacks,
    };

    const statColumn = statColumnMap[statType];
    if (!statColumn) {
      throw new Error(`Invalid stat type: ${statType}`);
    }

    return this.db
      .select()
      .from(playerStats)
      .innerJoin(players, eq(playerStats.playerId, players.id))
      .where(eq(playerStats.seasonId, seasonId))
      .orderBy(desc(statColumn))
      .limit(limit)
      .then((rows) => rows.map((r) => r.player_stats));
  }

  async upsert(stats: NewPlayerStats[]): Promise<void> {
    if (stats.length === 0) {
      return;
    }

    await this.db
      .insert(playerStats)
      .values(stats)
      .onConflictDoUpdate({
        target: [playerStats.playerId, playerStats.seasonId],
        set: {
          gamesPlayed: sql`excluded.games_played`,
          passingYards: sql`excluded.passing_yards`,
          passingTouchdowns: sql`excluded.passing_touchdowns`,
          interceptions: sql`excluded.interceptions`,
          completions: sql`excluded.completions`,
          attempts: sql`excluded.attempts`,
          rushingYards: sql`excluded.rushing_yards`,
          rushingTouchdowns: sql`excluded.rushing_touchdowns`,
          carries: sql`excluded.carries`,
          receivingYards: sql`excluded.receiving_yards`,
          receivingTouchdowns: sql`excluded.receiving_touchdowns`,
          receptions: sql`excluded.receptions`,
          targets: sql`excluded.targets`,
          tackles: sql`excluded.tackles`,
          sacks: sql`excluded.sacks`,
          forcedFumbles: sql`excluded.forced_fumbles`,
          defensiveInterceptions: sql`excluded.defensive_interceptions`,
          fieldGoalsMade: sql`excluded.field_goals_made`,
          fieldGoalsAttempted: sql`excluded.field_goals_attempted`,
          extraPointsMade: sql`excluded.extra_points_made`,
          extraPointsAttempted: sql`excluded.extra_points_attempted`,
          punts: sql`excluded.punts`,
          puntYards: sql`excluded.punt_yards`,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        },
      });
  }

  async incrementMany(stats: NewPlayerStats[]): Promise<void> {
    if (stats.length === 0) {
      return;
    }

    // Adds the given per-game deltas onto stored season totals. COALESCE guards
    // against NULLs in the nullable stat columns.
    const add = (column: { name: string }) =>
      sql.raw(`COALESCE(${column.name}, 0) + COALESCE(excluded.${column.name}, 0)`);

    await this.db
      .insert(playerStats)
      .values(stats)
      .onConflictDoUpdate({
        target: [playerStats.playerId, playerStats.seasonId],
        set: {
          gamesPlayed: add(playerStats.gamesPlayed),
          passingYards: add(playerStats.passingYards),
          passingTouchdowns: add(playerStats.passingTouchdowns),
          interceptions: add(playerStats.interceptions),
          completions: add(playerStats.completions),
          attempts: add(playerStats.attempts),
          rushingYards: add(playerStats.rushingYards),
          rushingTouchdowns: add(playerStats.rushingTouchdowns),
          carries: add(playerStats.carries),
          receivingYards: add(playerStats.receivingYards),
          receivingTouchdowns: add(playerStats.receivingTouchdowns),
          receptions: add(playerStats.receptions),
          targets: add(playerStats.targets),
          tackles: add(playerStats.tackles),
          sacks: add(playerStats.sacks),
          forcedFumbles: add(playerStats.forcedFumbles),
          defensiveInterceptions: add(playerStats.defensiveInterceptions),
          fieldGoalsMade: add(playerStats.fieldGoalsMade),
          fieldGoalsAttempted: add(playerStats.fieldGoalsAttempted),
          extraPointsMade: add(playerStats.extraPointsMade),
          extraPointsAttempted: add(playerStats.extraPointsAttempted),
          punts: add(playerStats.punts),
          puntYards: add(playerStats.puntYards),
          updatedAt: sql`CURRENT_TIMESTAMP`,
        },
      });
  }

  async createMany(stats: NewPlayerStats[]): Promise<void> {
    if (stats.length === 0) {
      return;
    }

    await this.db.insert(playerStats).values(stats);
  }

  async deleteBySeason(seasonId: string): Promise<void> {
    await this.db.delete(playerStats).where(eq(playerStats.seasonId, seasonId));
  }
}
