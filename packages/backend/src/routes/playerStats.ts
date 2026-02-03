import { Router } from 'express';

import {
  getStatLeaders,
  getPlayerStats,
  updatePlayerStat,
  batchUpdateStats,
  recalculateSeasonStats,
} from '@/controllers/playerStatsController';

const router = Router();

/**
 * Player Stats Routes
 * Handles player statistics and leaderboards
 */

// Get stat leaders for a season
router.get('/leaders/:seasonId', getStatLeaders);

// Get player stats for a season
router.get('/:playerId/:seasonId', getPlayerStats);

// Update player stat (admin/testing)
router.post('/update', updatePlayerStat);

// Batch update stats (admin/testing)
router.post('/batch-update', batchUpdateStats);

// Recalculate all stats for a season from saved plays (admin/data-fix)
router.post('/recalculate/:seasonId', recalculateSeasonStats);

export { router as playerStatsRouter };
