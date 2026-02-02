/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response, NextFunction } from 'express';
import { eq, sql } from 'drizzle-orm';
import { playerStatsTrackerService } from '@/services/playerStatsTracker';
import { NotFoundError } from '@/middleware/errorHandler';
import { getDatabase, initDatabase } from '@/db/connection';
import { users, players, playerStats, teams, games } from '@/db/schema';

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
      // ONLY if not already in top 10 to avoid duplication
      if (userId) {
        const userTeamPlayer = await PlayerStatsController.getUserTeamPlayerForStats(
          seasonId,
          userId,
          leaders
        );
        if (Object.keys(userTeamPlayer).length > 0) {
          (leaders as unknown as Record<string, unknown>).userTeamPlayer = userTeamPlayer;
        }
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
   * Only includes player if NOT already in top 10 leaders to avoid duplication
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static getUserTeamPlayerForStats = async (
    seasonId: string,
    userId: string,
    leaders?: any // Pass the leaders to check for duplicates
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
    const teamQuery = await db.select().from(teams).where(eq(teams.id, userTeamId)).limit(1);

    if (!teamQuery.length) return {};

    // Get real players from the team
    const teamPlayers = (await db
      .select({
        playerId: players.id,
        playerName: sql<string>`${players.firstName} || ' ' || ${players.lastName}`,
        position: players.position,
      })
      .from(players)
      .where(eq(players.teamId, userTeamId))) as any[];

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
      const qbStats = (await db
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
        .where(
          sql`${playerStats.seasonId} = ${seasonId} AND ${players.teamId} = ${userTeamId} AND ${players.position} = 'QB'`
        )
        .limit(1)) as any[];

      if (qbStats.length > 0) {
        const qb = qbStats[0];
        const playerName = `${qb.firstName} ${qb.lastName}`;
        console.log(`Found QB stats: ${playerName}`);

        // Check if QB is already in top 10 passing leaders
        const qbAlreadyInLeaders = leaders?.passingYards?.some(
          (leader: any) => leader.playerId === qb.playerId
        );

        if (!qbAlreadyInLeaders) {
          // Calculate QB rank
          const allQbStats = (await db
            .select({
              playerId: playerStats.playerId,
              passingYards: playerStats.passingYards,
            })
            .from(playerStats)
            .innerJoin(players, eq(playerStats.playerId, players.id))
            .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.position} = 'QB'`)
            .orderBy(sql`COALESCE(${playerStats.passingYards}, 0) DESC`)) as any[];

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
            fieldGoalsMade: qb.fieldGoalsMade,
            fieldGoalsAttempted: qb.fieldGoalsAttempted,
            extraPointsMade: qb.extraPointsMade,
            extraPointsAttempted: qb.extraPointsAttempted,
            rank: qbRank,
          };
          result.passingTouchdowns = result.passingYards;
        }
      }
    } catch (error) {
      console.log('Error fetching QB stats:', error);
    }

    // For RB categories, try to find real stats
    try {
      const rbStats = (await db
        .select({
          playerId: playerStats.playerId,
          seasonId: playerStats.seasonId,
          gamesPlayed: playerStats.gamesPlayed,
          passingYards: playerStats.passingYards,
          passingTouchdowns: playerStats.passingTouchdowns,
          rushingYards: playerStats.rushingYards,
          rushingTouchdowns: playerStats.rushingTouchdowns,
          receivingYards: playerStats.receivingYards,
          receivingTouchdowns: playerStats.receivingTouchdowns,
          carries: playerStats.carries,
          receptions: playerStats.receptions,
          targets: playerStats.targets,
          fieldGoalsMade: playerStats.fieldGoalsMade,
          fieldGoalsAttempted: playerStats.fieldGoalsAttempted,
          extraPointsMade: playerStats.extraPointsMade,
          extraPointsAttempted: playerStats.extraPointsAttempted,
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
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
        .where(
          sql`${playerStats.seasonId} = ${seasonId} AND ${players.teamId} = ${userTeamId} AND ${players.position} = 'RB'`
        )
        .orderBy(sql`COALESCE(${playerStats.rushingYards}, 0) DESC`)
        .limit(1)) as any[];

      if (rbStats.length > 0) {
        const rb = rbStats[0];
        const playerName = `${rb.firstName} ${rb.lastName}`;
        console.log(`Found RB stats: ${playerName}`);

        // Check if RB is already in top 10 rushing leaders
        const rbAlreadyInLeaders = leaders?.rushingYards?.some(
          (leader: any) => leader.playerId === rb.playerId
        );

        if (!rbAlreadyInLeaders) {
          const allRbStats = (await db
            .select({
              playerId: playerStats.playerId,
              rushingYards: playerStats.rushingYards,
            })
            .from(playerStats)
            .innerJoin(players, eq(playerStats.playerId, players.id))
            .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.position} = 'RB'`)
            .orderBy(sql`COALESCE(${playerStats.rushingYards}, 0) DESC`)) as any[];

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
            passingYards: rb.passingYards || 0,
            passingTouchdowns: rb.passingTouchdowns || 0,
            interceptions: rb.interceptions || 0,
            completions: rb.completions || 0,
            attempts: rb.attempts || 0,
            rushingYards: rb.rushingYards || 0,
            rushingTouchdowns: rb.rushingTouchdowns || 0,
            carries: rb.carries || 0,
            receivingYards: rb.receivingYards || 0,
            receivingTouchdowns: rb.receivingTouchdowns || 0,
            receptions: rb.receptions || 0,
            targets: rb.targets || 0,
            tackles: 0,
            sacks: 0,
            forcedFumbles: 0,
            defensiveInterceptions: 0,
            fieldGoalsMade: rb.fieldGoalsMade || 0,
            fieldGoalsAttempted: rb.fieldGoalsAttempted || 0,
            extraPointsMade: rb.extraPointsMade || 0,
            extraPointsAttempted: rb.extraPointsAttempted || 0,
            rank: rbRank,
          };
          result.rushingTouchdowns = result.rushingYards;
        }
      }
    } catch (error) {
      console.log('Error fetching RB stats:', error);
    }

    // For Kicker (K) - Field Goals
    try {
      const kickerStats = (await db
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
          fieldGoalsAttempted: playerStats.fieldGoalsAttempted,
          extraPointsMade: playerStats.extraPointsMade,
          extraPointsAttempted: playerStats.extraPointsAttempted,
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
        .where(
          sql`${playerStats.seasonId} = ${seasonId} AND ${players.teamId} = ${userTeamId} AND ${players.position} = 'K'`
        )
        .limit(1)) as any[];

      if (kickerStats.length > 0) {
        const kicker = kickerStats[0];
        const playerName = `${kicker.firstName} ${kicker.lastName}`;
        console.log(`Found Kicker stats: ${playerName}`);

        // Check if Kicker is already in top 10 field goals leaders
        const kickerAlreadyInLeaders = leaders?.fieldGoalsMade?.some(
          (leader: any) => leader.playerId === kicker.playerId
        );

        if (!kickerAlreadyInLeaders) {
          // Calculate Kicker rank for field goals made
          const allKickerStats = (await db
            .select({
              playerId: playerStats.playerId,
              fieldGoalsMade: playerStats.fieldGoalsMade,
            })
            .from(playerStats)
            .innerJoin(players, eq(playerStats.playerId, players.id))
            .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.position} = 'K'`)
            .orderBy(sql`COALESCE(${playerStats.fieldGoalsMade}, 0) DESC`)) as any[];

          const kickerRank =
            allKickerStats.findIndex((p: any) => p.playerId === kicker.playerId) + 1;

          result.fieldGoalsMade = {
            playerId: kicker.playerId,
            playerName: playerName,
            position: kicker.position,
            teamId: kicker.teamId,
            teamName: kicker.teamName,
            teamCity: kicker.teamCity,
            teamAbbreviation: kicker.teamAbbreviation,
            teamPrimaryColor: kicker.teamPrimaryColor,
            teamSecondaryColor: kicker.teamSecondaryColor,
            seasonId: kicker.seasonId,
            gamesPlayed: kicker.gamesPlayed,
            passingYards: kicker.passingYards || 0,
            passingTouchdowns: kicker.passingTouchdowns || 0,
            interceptions: kicker.interceptions || 0,
            completions: kicker.completions || 0,
            attempts: kicker.attempts || 0,
            rushingYards: kicker.rushingYards || 0,
            rushingTouchdowns: kicker.rushingTouchdowns || 0,
            carries: kicker.carries || 0,
            receivingYards: kicker.receivingYards || 0,
            receivingTouchdowns: kicker.receivingTouchdowns || 0,
            receptions: kicker.receptions || 0,
            targets: kicker.targets || 0,
            fieldGoalsMade: kicker.fieldGoalsMade || 0,
            fieldGoalsAttempted: kicker.fieldGoalsAttempted || 0,
            extraPointsMade: kicker.extraPointsMade || 0,
            extraPointsAttempted: kicker.extraPointsAttempted || 0,
            rank: kickerRank,
          };
        }
      } else {
        // No stats found - return placeholder with 0 stats
        const kickerPlayer = playersByPosition['K'];
        if (kickerPlayer) {
          console.log(`No Kicker stats found, using placeholder: ${kickerPlayer.playerName}`);

          result.fieldGoalsMade = {
            playerId: kickerPlayer.playerId,
            playerName: kickerPlayer.playerName,
            position: kickerPlayer.position,
            teamId: userTeamId,
            teamName: teamQuery[0].name,
            teamCity: teamQuery[0].city,
            teamAbbreviation: teamQuery[0].abbreviation,
            teamPrimaryColor: teamQuery[0].primaryColor,
            teamSecondaryColor: teamQuery[0].secondaryColor,
            seasonId: seasonId,
            gamesPlayed: 0,
            passingYards: 0,
            passingTouchdowns: 0,
            interceptions: 0,
            completions: 0,
            attempts: 0,
            rushingYards: 0,
            rushingTouchdowns: 0,
            carries: 0,
            receivingYards: 0,
            receivingTouchdowns: 0,
            receptions: 0,
            targets: 0,
            fieldGoalsMade: 0,
            fieldGoalsAttempted: 0,
            extraPointsMade: 0,
            extraPointsAttempted: 0,
            rank: -1, // No rank since no stats
          };
        }
      }
    } catch (error) {
      console.log('Error fetching Kicker stats:', error);
    }

    // For WR (Wide Receiver) - Receiving
    try {
      const wrStats = (await db
        .select({
          playerId: playerStats.playerId,
          seasonId: playerStats.seasonId,
          gamesPlayed: playerStats.gamesPlayed,
          receptions: playerStats.receptions,
          receivingYards: playerStats.receivingYards,
          receivingTouchdowns: playerStats.receivingTouchdowns,
          targets: playerStats.targets,
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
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
        .where(
          sql`${playerStats.seasonId} = ${seasonId} AND ${players.teamId} = ${userTeamId} AND ${players.position} = 'WR'`
        )
        .orderBy(sql`COALESCE(${playerStats.receivingYards}, 0) DESC`)
        .limit(1)) as any[];

      if (wrStats.length > 0) {
        const wr = wrStats[0];
        const playerName = `${wr.firstName} ${wr.lastName}`;

        // Check if WR is already in top 10 receiving leaders
        const wrAlreadyInLeaders = leaders?.receivingYards?.some(
          (leader: any) => leader.playerId === wr.playerId
        );

        if (!wrAlreadyInLeaders) {
          const allWrStats = (await db
            .select({ playerId: playerStats.playerId, receivingYards: playerStats.receivingYards })
            .from(playerStats)
            .innerJoin(players, eq(playerStats.playerId, players.id))
            .where(sql`${playerStats.seasonId} = ${seasonId} AND ${players.position} = 'WR'`)
            .orderBy(sql`COALESCE(${playerStats.receivingYards}, 0) DESC`)) as any[];

          const wrRank = allWrStats.findIndex((p: any) => p.playerId === wr.playerId) + 1;

          result.receivingYards = {
            ...wr,
            playerName,
            rank: wrRank,
          };
          result.receivingTouchdowns = result.receivingYards;
        }
      }
    } catch (error) {
      console.log('Error fetching WR stats:', error);
    }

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

  /**
   * Recalculate all player stats from saved plays for a season
   * This is useful for fixing incorrect stats after logic changes
   * @route POST /api/player-stats/recalculate/:seasonId
   */
  static recalculateSeasonStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { seasonId } = req.params;

      const db = getDatabase();
      if (!db) {
        throw new Error('Database not initialized');
      }

      console.log(`[PlayerStats] Starting recalculation for season ${seasonId}...`);

      // Get all games in this season
      const seasonGames = await db
        .select({
          id: games.id,
          homeTeamId: games.homeTeamId,
          awayTeamId: games.awayTeamId,
        })
        .from(games)
        .where(eq(games.seasonId, seasonId));

      console.log(`[PlayerStats] Found ${seasonGames.length} games in season`);

      // Delete existing player stats for this season
      await db.delete(playerStats).where(eq(playerStats.seasonId, seasonId));

      console.log(`[PlayerStats] Deleted existing player stats for season`);

      // Recalculate stats for each game
      let processedGames = 0;
      for (const game of seasonGames) {
        try {
          // Import ScheduleController to use the calculation function
          const { ScheduleController } = await import('@/controllers/scheduleController');

          await ScheduleController.calculateAndSavePlayerStatsFromPlays(
            db,
            game.id,
            game.homeTeamId,
            game.awayTeamId
          );

          processedGames++;
        } catch (error) {
          console.error(`[PlayerStats] Error processing game ${game.id}:`, error);
        }
      }

      console.log(
        `[PlayerStats] Recalculation complete: ${processedGames}/${seasonGames.length} games processed`
      );

      res.json({
        success: true,
        message: `Stats recalculated successfully for ${processedGames} games`,
        gamesProcessed: processedGames,
        totalGames: seasonGames.length,
      });
    } catch (error) {
      console.error('[PlayerStats] Error recalculting stats:', error);
      next(error);
    }
  };
}
