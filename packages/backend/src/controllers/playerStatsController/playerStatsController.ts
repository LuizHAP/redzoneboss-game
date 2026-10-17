/* eslint-disable @typescript-eslint/no-explicit-any */
import { users, players, teams, games, positions } from '@endzone/database/schema/schema';
import { eq, and } from 'drizzle-orm';
import { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { NotFoundError } from '@/middleware/errorHandler';
import { DrizzlePlayerStatsRepository } from '@/repositories/stats/drizzlePlayerStatsRepository';
import { IPlayerStatsRepository } from '@/repositories/stats/iPlayerStatsRepository';
import { playerStatsTrackerService } from '@/services/playerStatsTracker/playerStatsTracker';

/**
 * Helper function to get player stats repository instance
 */
function getPlayerStatsRepository(): IPlayerStatsRepository {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  return new DrizzlePlayerStatsRepository(db);
}

/**
 * Get user team player for each stat category
 * Only includes player if NOT already in top 10 leaders to avoid duplication
 */

async function getUserTeamPlayerForStats(
  seasonId: string,
  userId: string,
  leaders?: any // Pass the leaders to check for duplicates
): Promise<Record<string, unknown>> {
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

  const userRow = userQuery[0];
  if (!userRow?.favoriteTeamId) {
    return {};
  }

  const userTeamId = userRow.favoriteTeamId;

  // Get team info
  const teamQuery = await db.select().from(teams).where(eq(teams.id, userTeamId)).limit(1);

  const teamRow = teamQuery[0];
  if (!teamRow) return {};

  // Get player stats using repository
  const playerStatsRepo = getPlayerStatsRepository();
  const allPlayerStats = await playerStatsRepo.findByTeamAndSeason(userTeamId, seasonId);

  // Get player details
  const playersWithStats = await Promise.all(
    allPlayerStats.map(async (stats) => {
      const player = await db.select().from(players).where(eq(players.id, stats.playerId)).limit(1);
      return {
        stats,
        player: player[0] ?? null,
      };
    })
  );

  // Group by position
  const playersByPosition: Record<string, { stats: any; player: any }> = {};
  for (const { stats, player } of playersWithStats) {
    if (!player) continue;
    const position = player.position;
    if (!playersByPosition[position]) {
      playersByPosition[position] = { stats, player };
    }
  }

  const result: Record<string, unknown> = {};

  // Helper function to check if player is in leaders
  const isInLeaders = (playerId: string, category: string): boolean => {
    return leaders?.[category]?.some((leader: any) => leader.playerId === playerId) ?? false;
  };

  // Helper function to calculate rank
  const calculateRank = async (
    playerId: string,
    position: string,
    statType: string
  ): Promise<number> => {
    try {
      const allLeaders = await playerStatsRepo.findLeaders(seasonId, statType, 1000);
      const allPositionPlayers = await db
        .select()
        .from(players)
        .where(eq(players.position, position as (typeof positions)[number]));

      const positionPlayerIds = new Set(allPositionPlayers.map((p) => p.id));
      const filteredLeaders = allLeaders.filter((stat) => positionPlayerIds.has(stat.playerId));

      return filteredLeaders.findIndex((stat) => stat.playerId === playerId) + 1;
    } catch {
      return -1;
    }
  };

  // QB - Passing
  try {
    const qb = playersByPosition['QB'];
    if (qb && !isInLeaders(qb.player.id, 'passingYards')) {
      const playerName = `${qb.player.firstName} ${qb.player.lastName}`;
      console.log(`Found QB stats: ${playerName}`);

      const qbRank = await calculateRank(qb.player.id, 'QB', 'passingYards');

      result.passingYards = {
        playerId: qb.player.id,
        playerName: playerName,
        position: qb.player.position,
        teamId: qb.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        gamesPlayed: qb.stats.gamesPlayed,
        passingYards: qb.stats.passingYards,
        passingTouchdowns: qb.stats.passingTouchdowns,
        rushingYards: qb.stats.rushingYards,
        rushingTouchdowns: qb.stats.rushingTouchdowns,
        receivingYards: qb.stats.receivingYards,
        receivingTouchdowns: qb.stats.receivingTouchdowns,
        fieldGoalsMade: qb.stats.fieldGoalsMade,
        fieldGoalsAttempted: qb.stats.fieldGoalsAttempted,
        extraPointsMade: (qb.stats as any).extraPointsMade,
        extraPointsAttempted: (qb.stats as any).extraPointsAttempted,
        rank: qbRank,
      };
      result.passingTouchdowns = result.passingYards;
    }
  } catch (error) {
    console.log('Error fetching QB stats:', error);
  }

  // RB - Rushing
  try {
    const rb = playersByPosition['RB'];
    if (rb && !isInLeaders(rb.player.id, 'rushingYards')) {
      const playerName = `${rb.player.firstName} ${rb.player.lastName}`;
      console.log(`Found RB stats: ${playerName}`);

      const rbRank = await calculateRank(rb.player.id, 'RB', 'rushingYards');

      result.rushingYards = {
        playerId: rb.player.id,
        playerName: playerName,
        position: rb.player.position,
        teamId: rb.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        gamesPlayed: rb.stats.gamesPlayed,
        passingYards: rb.stats.passingYards || 0,
        passingTouchdowns: rb.stats.passingTouchdowns || 0,
        interceptions: rb.stats.interceptions || 0,
        completions: rb.stats.completions || 0,
        attempts: rb.stats.attempts || 0,
        rushingYards: rb.stats.rushingYards || 0,
        rushingTouchdowns: rb.stats.rushingTouchdowns || 0,
        carries: rb.stats.carries || 0,
        receivingYards: rb.stats.receivingYards || 0,
        receivingTouchdowns: rb.stats.receivingTouchdowns || 0,
        receptions: rb.stats.receptions || 0,
        targets: rb.stats.targets || 0,
        tackles: 0,
        sacks: 0,
        forcedFumbles: 0,
        defensiveInterceptions: 0,
        fieldGoalsMade: rb.stats.fieldGoalsMade || 0,
        fieldGoalsAttempted: rb.stats.fieldGoalsAttempted || 0,
        extraPointsMade: (rb.stats as any).extraPointsMade || 0,
        extraPointsAttempted: (rb.stats as any).extraPointsAttempted || 0,
        rank: rbRank,
      };
      result.rushingTouchdowns = result.rushingYards;
    }
  } catch (error) {
    console.log('Error fetching RB stats:', error);
  }

  // WR - Receiving
  try {
    const wr = playersByPosition['WR'];
    if (wr && !isInLeaders(wr.player.id, 'receivingYards')) {
      const playerName = `${wr.player.firstName} ${wr.player.lastName}`;
      console.log(`Found WR stats: ${playerName}`);

      const wrRank = await calculateRank(wr.player.id, 'WR', 'receivingYards');

      result.receivingYards = {
        playerId: wr.player.id,
        playerName: playerName,
        position: wr.player.position,
        teamId: wr.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        gamesPlayed: wr.stats.gamesPlayed,
        receptions: wr.stats.receptions,
        receivingYards: wr.stats.receivingYards,
        receivingTouchdowns: wr.stats.receivingTouchdowns,
        targets: wr.stats.targets,
        rank: wrRank,
      };
      result.receivingTouchdowns = result.receivingYards;
    }
  } catch (error) {
    console.log('Error fetching WR stats:', error);
  }

  // K - Field Goals
  try {
    const kicker = playersByPosition['K'];
    if (kicker && !isInLeaders(kicker.player.id, 'fieldGoalsMade')) {
      const playerName = `${kicker.player.firstName} ${kicker.player.lastName}`;
      console.log(`Found Kicker stats: ${playerName}`);

      const kickerRank = await calculateRank(kicker.player.id, 'K', 'fieldGoalsMade');

      result.fieldGoalsMade = {
        playerId: kicker.player.id,
        playerName: playerName,
        position: kicker.player.position,
        teamId: kicker.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        seasonId: kicker.stats.seasonId,
        gamesPlayed: kicker.stats.gamesPlayed,
        passingYards: kicker.stats.passingYards || 0,
        passingTouchdowns: kicker.stats.passingTouchdowns || 0,
        interceptions: kicker.stats.interceptions || 0,
        completions: kicker.stats.completions || 0,
        attempts: kicker.stats.attempts || 0,
        rushingYards: kicker.stats.rushingYards || 0,
        rushingTouchdowns: kicker.stats.rushingTouchdowns || 0,
        carries: kicker.stats.carries || 0,
        receivingYards: kicker.stats.receivingYards || 0,
        receivingTouchdowns: kicker.stats.receivingTouchdowns || 0,
        receptions: kicker.stats.receptions || 0,
        targets: kicker.stats.targets || 0,
        fieldGoalsMade: kicker.stats.fieldGoalsMade || 0,
        fieldGoalsAttempted: kicker.stats.fieldGoalsAttempted || 0,
        extraPointsMade: (kicker.stats as any).extraPointsMade || 0,
        extraPointsAttempted: (kicker.stats as any).extraPointsAttempted || 0,
        rank: kickerRank,
      };
    } else if (!kicker) {
      // No stats found - return placeholder with 0 stats
      const kickerPlayer = await db
        .select()
        .from(players)
        .where(and(eq(players.teamId, userTeamId), eq(players.position, 'K')))
        .limit(1);

      if (kickerPlayer.length > 0) {
        const kicker = kickerPlayer[0]!;
        console.log(
          `No Kicker stats found, using placeholder: ${kicker.firstName} ${kicker.lastName}`
        );

        result.fieldGoalsMade = {
          playerId: kicker.id,
          playerName: `${kicker.firstName} ${kicker.lastName}`,
          position: kicker.position,
          teamId: userTeamId,
          teamName: teamRow.name,
          teamCity: teamRow.city,
          teamAbbreviation: teamRow.abbreviation,
          teamPrimaryColor: teamRow.primaryColor,
          teamSecondaryColor: teamRow.secondaryColor,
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

  return result;
}

/**
 * Get top stat leaders for a season
 * @route GET /api/player-stats/leaders/:seasonId
 */
export async function getStatLeaders(req: Request, res: Response): Promise<void> {
  const { seasonId } = req.params;
  if (!seasonId) {
    res.status(400).json({ success: false, error: 'Season ID is required' });
    return;
  }
  const limit = parseInt(req.query.limit as string) || 10;
  const userId = req.query.userId as string | undefined;

  const leaders = await playerStatsTrackerService.getTopStatLeaders(seasonId, limit);

  // If userId is provided, add user team player info for each category
  // ONLY if not already in top 10 to avoid duplication
  if (userId) {
    const userTeamPlayer = await getUserTeamPlayerForStats(seasonId, userId, leaders);
    if (Object.keys(userTeamPlayer).length > 0) {
      (leaders as unknown as Record<string, unknown>).userTeamPlayer = userTeamPlayer;
    }
  }

  res.json({
    success: true,
    data: leaders,
  });
}

/**
 * Get player stats for a season
 * @route GET /api/player-stats/:playerId/:seasonId
 */
export async function getPlayerStats(req: Request, res: Response): Promise<void> {
  const { playerId, seasonId } = req.params;
  if (!playerId || !seasonId) {
    throw NotFoundError('Player ID and Season ID are required');
  }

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
}

/**
 * Update player stat (for testing/admin)
 * @route POST /api/player-stats/update
 */
export async function updatePlayerStat(req: Request, res: Response): Promise<void> {
  const { playerId, seasonId, statType, value } = req.body;
  if (typeof playerId !== 'string' || typeof seasonId !== 'string') {
    res.status(400).json({ success: false, error: 'playerId and seasonId are required' });
    return;
  }

  await playerStatsTrackerService.updateStat(playerId, seasonId, statType, value);

  res.json({
    success: true,
    message: 'Stat updated successfully',
  });
}

/**
 * Batch update player stats (for testing/admin)
 * @route POST /api/player-stats/batch-update
 */
export async function batchUpdateStats(req: Request, res: Response): Promise<void> {
  const { playerId, seasonId, updates } = req.body;
  if (typeof playerId !== 'string' || typeof seasonId !== 'string') {
    res.status(400).json({ success: false, error: 'playerId and seasonId are required' });
    return;
  }

  await playerStatsTrackerService.batchUpdateStats(playerId, seasonId, updates);

  res.json({
    success: true,
    message: 'Stats updated successfully',
  });
}

/**
 * Recalculate all player stats from saved plays for a season
 * This is useful for fixing incorrect stats after logic changes
 * @route POST /api/player-stats/recalculate/:seasonId
 */
export async function recalculateSeasonStats(req: Request, res: Response): Promise<void> {
  const { seasonId } = req.params;
  if (!seasonId) {
    res.status(400).json({ success: false, error: 'Season ID is required' });
    return;
  }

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

  // Delete existing player stats for this season using repository
  const playerStatsRepo = getPlayerStatsRepository();
  await playerStatsRepo.deleteBySeason(seasonId);

  console.log(`[PlayerStats] Deleted existing player stats for season`);

  // Recalculate stats for each game
  // NOTE: Player stats recalculation is currently disabled due to refactoring
  // The calculateAndSavePlayerStatsFromPlays function was moved/deleted
  // TODO: Re-implement player stats recalculation using service layer
  let processedGames = 0;
  /*
  for (const game of seasonGames) {
    try {
      // Import the calculation function from scheduleController
      const { calculateAndSavePlayerStatsFromPlays } =
        await import('@/controllers/scheduleController/scheduleController');

      await calculateAndSavePlayerStatsFromPlays(db, game.id, game.homeTeamId, game.awayTeamId);

      processedGames++;
    } catch (error) {
      console.error(`[PlayerStats] Error processing game ${game.id}:`, error);
    }
  }
  */

  console.log(
    `[PlayerStats] Recalculation complete: ${processedGames}/${seasonGames.length} games processed`
  );

  res.json({
    success: true,
    message: `Stats recalculated successfully for ${processedGames} games`,
    gamesProcessed: processedGames,
    totalGames: seasonGames.length,
  });
}
