import type { PositionValue } from '@endzone/shared/schemas/player';
import { eq, and, desc, sql } from 'drizzle-orm';

import type { PlayerSeasonStats, TopStatLeaders, StatImpact, StatType } from './types';

import { getDatabase } from '@/db/connection';
import { playerStats, players, teams } from '@/db/schema';

/**
 * Player Stats Tracker Service
 *
 * Tracks and updates player statistics during games
 * Calculates performance impact on player development
 */
export class PlayerStatsTrackerService {
  /**
   * Update player stat for current season
   */
  async updateStat(
    playerId: string,
    seasonId: string,
    statType: StatType,
    value: number
  ): Promise<void> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    // Get or create player stats for season
    const existing = await db
      .select()
      .from(playerStats)
      .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)))
      .limit(1);

    if (existing.length === 0) {
      // Create new stats record
      await db.insert(playerStats).values({
        playerId,
        seasonId,
        gamesPlayed: 0,
        [statType]: value,
      });
    } else {
      const row = existing[0];
      if (!row) throw new Error('Player stats row not found');
      const currentValue = (row[statType as keyof typeof row] as number) || 0;
      await db
        .update(playerStats)
        .set({
          [statType]: currentValue + value,
          updatedAt: new Date().toISOString(),
        })
        .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)));
    }
  }

  /**
   * Batch update multiple stats at once (more efficient)
   * Uses upsert to handle race conditions from concurrent game simulations
   */
  async batchUpdateStats(
    playerId: string,
    seasonId: string,
    updates: Partial<Record<StatType, number>>
  ): Promise<void> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    // Build insert values with all stats initialized to 0
    const insertValues = {
      playerId,
      seasonId,
      gamesPlayed: 0,
      passingYards: updates.passingYards || 0,
      passingTouchdowns: updates.passingTouchdowns || 0,
      interceptions: updates.interceptions || 0,
      completions: updates.completions || 0,
      attempts: updates.attempts || 0,
      rushingYards: updates.rushingYards || 0,
      rushingTouchdowns: updates.rushingTouchdowns || 0,
      carries: updates.carries || 0,
      receivingYards: updates.receivingYards || 0,
      receivingTouchdowns: updates.receivingTouchdowns || 0,
      receptions: updates.receptions || 0,
      targets: updates.targets || 0,
      tackles: updates.tackles || 0,
      sacks: updates.sacks || 0,
      forcedFumbles: updates.forcedFumbles || 0,
      defensiveInterceptions: updates.defensiveInterceptions || 0,
      fieldGoalsMade: updates.fieldGoalsMade || 0,
      fieldGoalsAttempted: updates.fieldGoalsAttempted || 0,
      extraPointsMade: updates.extraPointsMade || 0,
      extraPointsAttempted: updates.extraPointsAttempted || 0,
    };

    // Use onConflictDoUpdate to handle race conditions
    // If record exists, increment stats; if not, insert new record
    await db
      .insert(playerStats)
      .values(insertValues)
      .onConflictDoUpdate({
        target: [playerStats.playerId, playerStats.seasonId],
        set: {
          updatedAt: new Date().toISOString(),
        },
      })
      .run();

    // Now update with increments for the actual stats we want to add
    if (Object.keys(updates).length > 0) {
      const setClause: Record<string, number | string | ReturnType<typeof sql>> = {
        updatedAt: new Date().toISOString(),
      };

      for (const [statType, value] of Object.entries(updates)) {
        const column = playerStats[statType as keyof typeof playerStats];
        if (column) {
          setClause[statType] = sql`${column} + ${value}`;
        }
      }

      await db
        .update(playerStats)
        .set(setClause)
        .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)));
    }
  }

  /**
   * Increment games played for a player
   * Uses upsert to handle race conditions from concurrent game simulations
   */
  async incrementGamesPlayed(playerId: string, seasonId: string): Promise<void> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    // Insert with default values, or update if exists
    await db
      .insert(playerStats)
      .values({
        playerId,
        seasonId,
        gamesPlayed: 0,
      })
      .onConflictDoUpdate({
        target: [playerStats.playerId, playerStats.seasonId],
        set: {
          gamesPlayed: sql`${playerStats.gamesPlayed} + 1`,
          updatedAt: new Date().toISOString(),
        },
      })
      .run();
  }

  /**
   * Get top stat leaders for a season
   * NOTE: Uses LEFT JOIN from players to include ALL players, even those without stats (shown as 0)
   */
  async getTopStatLeaders(seasonId: string, limit = 10): Promise<TopStatLeaders> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    const getLeaders = async (statColumn: string, positionFilter?: PositionValue) => {
      // LEFT JOIN from players to playerStats ensures ALL players are included
      // Players without stats will have NULL values, which we COALESCE to 0

      // Fetch more than needed for field goals to allow proper sorting
      const fetchLimit = statColumn === 'field_goals_made' ? limit * 3 : limit;

      const results = await db
        .select({
          playerId: players.id,
          playerName: sql<string>`${players.firstName} || ' ' || ${players.lastName}`,
          position: players.position,
          teamId: players.teamId,
          teamName: teams.name,
          teamCity: teams.city,
          teamAbbreviation: teams.abbreviation,
          teamPrimaryColor: teams.primaryColor,
          teamSecondaryColor: teams.secondaryColor,
          seasonId: sql<string>`COALESCE(${playerStats.seasonId}, ${seasonId})`,
          gamesPlayed: sql<number>`COALESCE(${playerStats.gamesPlayed}, 0)`,
          passingYards: sql<number>`COALESCE(${playerStats.passingYards}, 0)`,
          passingTouchdowns: sql<number>`COALESCE(${playerStats.passingTouchdowns}, 0)`,
          interceptions: sql<number>`COALESCE(${playerStats.interceptions}, 0)`,
          completions: sql<number>`COALESCE(${playerStats.completions}, 0)`,
          attempts: sql<number>`COALESCE(${playerStats.attempts}, 0)`,
          rushingYards: sql<number>`COALESCE(${playerStats.rushingYards}, 0)`,
          rushingTouchdowns: sql<number>`COALESCE(${playerStats.rushingTouchdowns}, 0)`,
          carries: sql<number>`COALESCE(${playerStats.carries}, 0)`,
          receivingYards: sql<number>`COALESCE(${playerStats.receivingYards}, 0)`,
          receivingTouchdowns: sql<number>`COALESCE(${playerStats.receivingTouchdowns}, 0)`,
          receptions: sql<number>`COALESCE(${playerStats.receptions}, 0)`,
          targets: sql<number>`COALESCE(${playerStats.targets}, 0)`,
          tackles: sql<number>`COALESCE(${playerStats.tackles}, 0)`,
          sacks: sql<number>`COALESCE(${playerStats.sacks}, 0)`,
          forcedFumbles: sql<number>`COALESCE(${playerStats.forcedFumbles}, 0)`,
          defensiveInterceptions: sql<number>`COALESCE(${playerStats.defensiveInterceptions}, 0)`,
          fieldGoalsMade: sql<number>`COALESCE(${playerStats.fieldGoalsMade}, 0)`,
          fieldGoalsAttempted: sql<number>`COALESCE(${playerStats.fieldGoalsAttempted}, 0)`,
          extraPointsMade: sql<number>`COALESCE(${playerStats.extraPointsMade}, 0)`,
          extraPointsAttempted: sql<number>`COALESCE(${playerStats.extraPointsAttempted}, 0)`,
        })
        .from(players)
        .leftJoin(
          playerStats,
          and(eq(playerStats.playerId, players.id), eq(playerStats.seasonId, seasonId))
        )
        .leftJoin(teams, eq(players.teamId, teams.id))
        .where(positionFilter ? eq(players.position, positionFilter) : undefined)
        .orderBy(desc(sql.raw(statColumn)))
        .limit(fetchLimit);

      // Custom sorting for field goals with proper tiebreaker
      if (statColumn === 'field_goals_made') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const sorted = results.sort((a: any, b: any) => {
          // Primary sort: field goals made (descending)
          if (b.fieldGoalsMade !== a.fieldGoalsMade) {
            return b.fieldGoalsMade - a.fieldGoalsMade;
          }
          // Secondary sort: field goals attempted (descending) as tiebreaker
          return b.fieldGoalsAttempted - a.fieldGoalsAttempted;
        });
        return sorted.slice(0, limit);
      }

      return results;
    };

    const [
      passingYardsLeaders,
      passingTDLeaders,
      rushingYardsLeaders,
      rushingTDLeaders,
      receivingYardsLeaders,
      receivingTDLeaders,
      fieldGoalsLeaders,
    ] = await Promise.all([
      getLeaders('passing_yards'),
      getLeaders('passing_touchdowns'),
      getLeaders('rushing_yards'),
      getLeaders('rushing_touchdowns'),
      getLeaders('receiving_yards'),
      getLeaders('receiving_touchdowns'),
      getLeaders('field_goals_made', 'K'),
    ]);

    return {
      passingYards: passingYardsLeaders as PlayerSeasonStats[],
      passingTouchdowns: passingTDLeaders as PlayerSeasonStats[],
      rushingYards: rushingYardsLeaders as PlayerSeasonStats[],
      rushingTouchdowns: rushingTDLeaders as PlayerSeasonStats[],
      receivingYards: receivingYardsLeaders as PlayerSeasonStats[],
      receivingTouchdowns: receivingTDLeaders as PlayerSeasonStats[],
      // Note: tackles, sacks, and interceptions removed until fully implemented
      tackles: [] as PlayerSeasonStats[],
      sacks: [] as PlayerSeasonStats[],
      interceptions: [] as PlayerSeasonStats[],
      fieldGoalsMade: fieldGoalsLeaders as PlayerSeasonStats[],
    };
  }

  /**
   * Calculate performance rating and development impact based on stats
   */
  calculateStatImpact(stats: PlayerSeasonStats, position: string): StatImpact {
    let performanceRating = 50; // Base 50/100
    let developmentBonus = 0;

    // QB performance
    if (position === 'QB') {
      const yardsPerGame = stats.passingYards / Math.max(stats.gamesPlayed, 1);
      const tdRate = stats.passingTouchdowns / Math.max(stats.attempts, 1);
      const intRate = stats.interceptions / Math.max(stats.attempts, 1);
      const completionPct = stats.completions / Math.max(stats.attempts, 1);

      performanceRating = Math.min(
        100,
        yardsPerGame / 3 + // 300 yards = 100 points
          tdRate * 1000 + // 5% TD rate = 50 points
          (1 - intRate) * 40 + // Low INT rate = up to 40 points
          completionPct * 30 // 70% completion = 21 points
      );

      // Development bonus
      if (performanceRating >= 85) developmentBonus = 3;
      else if (performanceRating >= 75) developmentBonus = 2;
      else if (performanceRating >= 65) developmentBonus = 1;
      else if (performanceRating < 40) developmentBonus = -1;
      else if (performanceRating < 30) developmentBonus = -2;
    }

    // RB performance
    else if (position === 'RB') {
      const yardsPerGame = stats.rushingYards / Math.max(stats.gamesPlayed, 1);
      const yardsPerCarry = stats.rushingYards / Math.max(stats.carries, 1);
      const tdRate = stats.rushingTouchdowns / Math.max(stats.gamesPlayed, 1);

      performanceRating = Math.min(
        100,
        yardsPerGame / 1.5 + // 150 yards/game = 100 points
          yardsPerCarry * 15 + // 6 YPC = 90 points
          tdRate * 20 // 1 TD/game = 20 points
      );

      if (performanceRating >= 85) developmentBonus = 3;
      else if (performanceRating >= 75) developmentBonus = 2;
      else if (performanceRating >= 65) developmentBonus = 1;
      else if (performanceRating < 40) developmentBonus = -1;
    }

    // WR/TE performance
    else if (position === 'WR' || position === 'TE') {
      const yardsPerGame = stats.receivingYards / Math.max(stats.gamesPlayed, 1);
      const yardsPerReception = stats.receivingYards / Math.max(stats.receptions, 1);
      const catchRate = stats.receptions / Math.max(stats.targets, 1);
      const tdRate = stats.receivingTouchdowns / Math.max(stats.gamesPlayed, 1);

      performanceRating = Math.min(
        100,
        yardsPerGame / 1.2 + // 120 yards/game = 100 points
          yardsPerReception * 5 + // 15 YPR = 75 points
          catchRate * 40 + // 75% catch rate = 30 points
          tdRate * 15 // 1 TD/game = 15 points
      );

      if (performanceRating >= 85) developmentBonus = 3;
      else if (performanceRating >= 75) developmentBonus = 2;
      else if (performanceRating >= 65) developmentBonus = 1;
      else if (performanceRating < 45) developmentBonus = -1;
    }

    // Defensive players
    else if (['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'].includes(position)) {
      const tacklesPerGame = stats.tackles / Math.max(stats.gamesPlayed, 1);
      const sacksPerGame = stats.sacks / Math.max(stats.gamesPlayed, 1);
      const turnovers = stats.defensiveInterceptions + stats.forcedFumbles;

      performanceRating = Math.min(
        100,
        tacklesPerGame * 8 + // 10 tackles/game = 80 points
          sacksPerGame * 40 + // 1 sack/game = 40 points
          turnovers * 3 // Each turnover = 3 points
      );

      if (performanceRating >= 80) developmentBonus = 3;
      else if (performanceRating >= 70) developmentBonus = 2;
      else if (performanceRating >= 60) developmentBonus = 1;
      else if (performanceRating < 35) developmentBonus = -1;
    }

    // Contract value estimation (in millions)
    const contractValue = Math.max(0.5, performanceRating / 5);

    return {
      performanceRating: Math.round(performanceRating),
      developmentBonus,
      contractValue: Math.round(contractValue * 100) / 100,
    };
  }

  /**
   * Get player stats for a season
   */
  async getPlayerSeasonStats(
    playerId: string,
    seasonId: string
  ): Promise<PlayerSeasonStats | null> {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized');

    const result = await db
      .select({
        playerId: playerStats.playerId,
        playerName: sql<string>`${players.firstName} || ' ' || ${players.lastName}`,
        position: players.position,
        teamId: players.teamId,
        seasonId: playerStats.seasonId,
        gamesPlayed: playerStats.gamesPlayed,
        passingYards: playerStats.passingYards,
        passingTouchdowns: playerStats.passingTouchdowns,
        interceptions: playerStats.interceptions,
        completions: playerStats.completions,
        attempts: playerStats.attempts,
        rushingYards: playerStats.rushingYards,
        rushingTouchdowns: playerStats.rushingTouchdowns,
        carries: playerStats.carries,
        receivingYards: playerStats.receivingYards,
        receivingTouchdowns: playerStats.receivingTouchdowns,
        receptions: playerStats.receptions,
        targets: playerStats.targets,
        tackles: playerStats.tackles,
        sacks: playerStats.sacks,
        forcedFumbles: playerStats.forcedFumbles,
        defensiveInterceptions: playerStats.defensiveInterceptions,
        fieldGoalsMade: playerStats.fieldGoalsMade,
        fieldGoalsAttempted: playerStats.fieldGoalsAttempted,
        extraPointsMade: playerStats.extraPointsMade,
        extraPointsAttempted: playerStats.extraPointsAttempted,
      })
      .from(playerStats)
      .innerJoin(players, eq(playerStats.playerId, players.id))
      .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)))
      .limit(1);

    return result.length > 0 ? (result[0] as PlayerSeasonStats) : null;
  }
}

// Export singleton instance
export const playerStatsTrackerService = new PlayerStatsTrackerService();

// Export types
export * from './types';
