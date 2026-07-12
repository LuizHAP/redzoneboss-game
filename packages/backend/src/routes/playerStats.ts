import { Router } from 'express';

import {
  getStatLeaders,
  getPlayerStats,
  updatePlayerStat,
  batchUpdateStats,
  recalculateSeasonStats,
} from '@/controllers/playerStatsController/playerStatsController';
import { asyncHandler } from '@/middleware/asyncHandler';

const router = Router();

/**
 * Player Stats Routes
 * Handles player statistics and leaderboards
 */

// Get stat leaders for a season
router.get('/leaders/:seasonId', asyncHandler(getStatLeaders));

// Get player stats for a season
router.get('/:playerId/:seasonId', asyncHandler(getPlayerStats));

// Update player stat (admin/testing)
router.post('/update', asyncHandler(updatePlayerStat));

// Batch update stats (admin/testing)
router.post('/batch-update', asyncHandler(batchUpdateStats));

// Recalculate all stats for a season from saved plays (admin/data-fix)
router.post('/recalculate/:seasonId', asyncHandler(recalculateSeasonStats));

export { router as playerStatsRouter };
