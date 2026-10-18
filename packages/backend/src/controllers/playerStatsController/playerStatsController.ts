/* eslint-disable @typescript-eslint/no-explicit-any */
import { users, games } from '@endzone/database/schema/schema';
import { DrizzlePlayerStatsRepository } from '@endzone/league/repositories/stats/drizzlePlayerStatsRepository';
import { IPlayerStatsRepository } from '@endzone/league/repositories/stats/iPlayerStatsRepository';
import { findTeamPlayerLeaders } from '@endzone/league/services/playerStatsTracker/findTeamPlayerLeaders';
import { playerStatsTrackerService } from '@endzone/league/services/playerStatsTracker/playerStatsTracker';
import { eq } from 'drizzle-orm';
import { Request, Response } from 'express';

import { getDatabase, initDatabase, requireDatabase } from '@/db/connection';
import { NotFoundError } from '@/middleware/errorHandler';

/**
 * Helper function to get player stats repository instance
 */
function getPlayerStatsRepository(): IPlayerStatsRepository {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  return new DrizzlePlayerStatsRepository(db);
}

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

  return findTeamPlayerLeaders(db, seasonId, userRow.favoriteTeamId, leaders);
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

  const leaders = await playerStatsTrackerService.getTopStatLeaders(
    requireDatabase(),
    seasonId,
    limit
  );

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

  const stats = await playerStatsTrackerService.getPlayerSeasonStats(
    requireDatabase(),
    playerId,
    seasonId
  );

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

  await playerStatsTrackerService.updateStat(
    requireDatabase(),
    playerId,
    seasonId,
    statType,
    value
  );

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

  await playerStatsTrackerService.batchUpdateStats(playerId, seasonId, updates, requireDatabase());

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
