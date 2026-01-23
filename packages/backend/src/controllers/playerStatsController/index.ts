import { Request, Response, NextFunction } from 'express';
import { eq, sql } from 'drizzle-orm';
import { playerStatsTrackerService } from '@/services/playerStatsTracker';
import { NotFoundError } from '@/middleware/errorHandler';
import { getDatabase, initDatabase } from '@/db/connection';
import { users, players, playerStats, teams } from '@/db/schema';

/**
 * Player Stats Controller
 * Handles player statistics endpoints
 */
export class PlayerStatsController {
  /**
   * Get top stat leaders for a season
   * @route GET /api/player-stats/leaders/:seasonId
   */
  static getStatLeaders = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { seasonId } = req.params;
      const limit = parseInt(req.query.limit as string) || 10;
      const userId = req.query.userId as string | undefined;

      const leaders = await playerStatsTrackerService.getTopStatLeaders(seasonId, limit);

      // If userId is provided, add user team player info for each category
      if (userId) {
        const userTeamPlayer = await PlayerStatsController.getUserTeamPlayerForStats(seasonId, userId);
        (leaders as unknown as Record<string, unknown>).userTeamPlayer = userTeamPlayer;
      }

      res.json({
        success: true,
        data: leaders,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get player stats for a season
   * @route GET /api/player-stats/:playerId/:seasonId
   */
  static getPlayerStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId, seasonId } = req.params;

      const stats = await playerStatsTrackerService.getPlayerSeasonStats(playerId, seasonId);

      if (!stats) {
        throw NotFoundError('Player stats not found for this season');
      }

      // Calculate performance impact
      const impact = playerStatsTrackerService.calculateStatImpact(stats, stats.position);

      res.json({
        success: true,
        data: {
          stats,
          impact,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get user team player for each stat category
   */
  static getUserTeamPlayerForStats = async (
    seasonId: string,
    userId: string
  ): Promise<Record<string, unknown>> => {
    console.log('getUserTeamPlayerForStats called with userId:', userId);
    initDatabase();
    const db = getDatabase();

    if (!db) {
      throw new Error('Database not initialized');
    }

    // Get user's favorite team
    const userQuery = await db
      .select({ favoriteTeamId: users.favoriteTeamId })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!userQuery.length || !userQuery[0].favoriteTeamId) {
      return {};
    }

    const userTeamId = userQuery[0].favoriteTeamId;

    // Get team info
    const teamQuery = await db
      .select()
      .from(teams)
      .where(eq(teams.id, userTeamId))
      .limit(1);

    if (!teamQuery.length) return {};

    const team = teamQuery[0] as any;

    // Get real players from the team
    const teamPlayers = await db
      .select({
        playerId: players.id,
        playerName: sql<string>`${players.firstName} || ' ' || ${players.lastName}`,
        position: players.position,
      })
      .from(players)
      .where(eq(players.teamId, userTeamId)) as any[];

    // Create a simple mapping of positions to players
    const playersByPosition: Record<string, any> = {};
    for (const player of teamPlayers) {
      if (!playersByPosition[player.position]) {
        playersByPosition[player.position] = player;
      }
    }

    const result: Record<string, unknown> = {};

    // For QB categories, try to find real stats
    try {
      const qbStats = await db
        .select({
          // Player stats fields
          playerId: playerStats.playerId,
          seasonId: playerStats.seasonId,
          gamesPlayed: playerStats.gamesPlayed,
          passingYards: playerStats.passingYards,
          passingTouchdowns: playerStats.passingTouchdowns,
          rushingYards: playerStats.rushingYards,
          rushingTouchdowns: playerStats.rushingTouchdowns,
          receivingYards: playerStats.receivingYards,
          receivingTouchdowns: playerStats.receivingTouchdowns,
          tackles: playerStats.tackles,
          sacks: playerStats.sacks,
          defensiveInterceptions: playerStats.defensiveInterceptions,
          fieldGoalsMade: playerStats.fieldGoalsMade,
          // Player info fields
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
          // Team info fields
          teamId: players.teamId,
          teamName: teams.name,
          teamCity: teams.city,
          teamAbbreviation: teams.abbreviation,
          teamPrimaryColor: teams.primaryColor,
          teamSecondaryColor: teams.secondaryColor,
        })
        .from(playerStats)
        .innerJoin(players, eq(playerStats.playerId, players.id))
        .innerJoin(teams, eq(players.teamId, teams.id))
        .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.teamId} = ${userTeamId} AND ${players.position} = 'QB'`)
        .limit(1) as any[];

      if (qbStats.length > 0) {
        const qb = qbStats[0];
        const playerName = `${qb.firstName} ${qb.lastName}`;
        console.log(`Found QB stats: ${playerName}`);

        // Calculate QB rank
        const allQbStats = await db
          .select({
            playerId: playerStats.playerId,
            passingYards: playerStats.passingYards,
          })
          .from(playerStats)
          .innerJoin(players, eq(playerStats.playerId, players.id))
          .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.position} = 'QB'`)
          .orderBy(sql`COALESCE(${playerStats.passingYards}, 0) DESC`) as any[];

        const qbRank = allQbStats.findIndex((p: any) => p.playerId === qb.playerId) + 1;

        result.passingYards = {
          playerId: qb.playerId,
          playerName: playerName,
          position: qb.position,
          teamId: qb.teamId,
          teamName: qb.teamName,
          teamCity: qb.teamCity,
          teamAbbreviation: qb.teamAbbreviation,
          teamPrimaryColor: qb.teamPrimaryColor,
          teamSecondaryColor: qb.teamSecondaryColor,
          gamesPlayed: qb.gamesPlayed,
          passingYards: qb.passingYards,
          passingTouchdowns: qb.passingTouchdowns,
          rushingYards: qb.rushingYards,
          rushingTouchdowns: qb.rushingTouchdowns,
          receivingYards: qb.receivingYards,
          receivingTouchdowns: qb.receivingTouchdowns,
          tackles: qb.tackles,
          sacks: qb.sacks,
          defensiveInterceptions: qb.defensiveInterceptions,
          fieldGoalsMade: qb.fieldGoalsMade,
          rank: qbRank,
        };
        result.passingTouchdowns = result.passingYards;
      }
    } catch (error) {
      console.log('Error fetching QB stats:', error);
    }

    // For RB categories, try to find real stats
    try {
      const rbStats = await db
        .select({
          // Player stats fields
          playerId: playerStats.playerId,
          seasonId: playerStats.seasonId,
          gamesPlayed: playerStats.gamesPlayed,
          passingYards: playerStats.passingYards,
          passingTouchdowns: playerStats.passingTouchdowns,
          rushingYards: playerStats.rushingYards,
          rushingTouchdowns: playerStats.rushingTouchdowns,
          receivingYards: playerStats.receivingYards,
          receivingTouchdowns: playerStats.receivingTouchdowns,
          tackles: playerStats.tackles,
          sacks: playerStats.sacks,
          defensiveInterceptions: playerStats.defensiveInterceptions,
          fieldGoalsMade: playerStats.fieldGoalsMade,
          // Player info fields
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
          // Team info fields
          teamId: players.teamId,
          teamName: teams.name,
          teamCity: teams.city,
          teamAbbreviation: teams.abbreviation,
          teamPrimaryColor: teams.primaryColor,
          teamSecondaryColor: teams.secondaryColor,
        })
        .from(playerStats)
        .innerJoin(players, eq(playerStats.playerId, players.id))
        .innerJoin(teams, eq(players.teamId, teams.id))
        .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.teamId} = ${userTeamId} AND ${players.position} = 'RB'`)
        .orderBy(sql`COALESCE(${playerStats.rushingYards}, 0) DESC`)
        .limit(1) as any[];

      if (rbStats.length > 0) {
        const rb = rbStats[0];
        const playerName = `${rb.firstName} ${rb.lastName}`;
        console.log(`Found RB stats: ${playerName}`);

        // Calculate RB rank for rushing yards
        const allRbStats = await db
          .select({
            playerId: playerStats.playerId,
            rushingYards: playerStats.rushingYards,
          })
          .from(playerStats)
          .innerJoin(players, eq(playerStats.playerId, players.id))
          .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.position} = 'RB'`)
          .orderBy(sql`COALESCE(${playerStats.rushingYards}, 0) DESC`) as any[];

        const rbRank = allRbStats.findIndex((p: any) => p.playerId === rb.playerId) + 1;

        result.rushingYards = {
          playerId: rb.playerId,
          playerName: playerName,
          position: rb.position,
          teamId: rb.teamId,
          teamName: rb.teamName,
          teamCity: rb.teamCity,
          teamAbbreviation: rb.teamAbbreviation,
          teamPrimaryColor: rb.teamPrimaryColor,
          teamSecondaryColor: rb.teamSecondaryColor,
          gamesPlayed: rb.gamesPlayed,
          passingYards: rb.passingYards,
          passingTouchdowns: rb.passingTouchdowns,
          rushingYards: rb.rushingYards,
          rushingTouchdowns: rb.rushingTouchdowns,
          receivingYards: rb.receivingYards,
          receivingTouchdowns: rb.receivingTouchdowns,
          tackles: rb.tackles,
          sacks: rb.sacks,
          defensiveInterceptions: rb.defensiveInterceptions,
          fieldGoalsMade: rb.fieldGoalsMade,
          rank: rbRank,
        };
        result.rushingTouchdowns = result.rushingYards;
      }
    } catch (error) {
      console.log('Error fetching RB stats:', error);
    }

    // For other positions, we could add more real stats fetching here in the future
    // For now, only QB and RB have real stats implemented

    return result;
  };

  /**
   * Update player stat (for testing/admin)
   * @route POST /api/player-stats/update
   */
  static updatePlayerStat = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId, seasonId, statType, value } = req.body;

      await playerStatsTrackerService.updateStat(playerId, seasonId, statType, value);

      res.json({
        success: true,
        message: 'Stat updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Batch update player stats (for testing/admin)
   * @route POST /api/player-stats/batch-update
   */
  static batchUpdateStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId, seasonId, updates } = req.body;

      await playerStatsTrackerService.batchUpdateStats(playerId, seasonId, updates);

      res.json({
        success: true,
        message: 'Stats updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}