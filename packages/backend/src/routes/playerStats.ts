import { Router } from 'express';
import { PlayerStatsController } from '../controllers/playerStatsController';

const router = Router();

/**
 * Player Stats Routes
 * Handles player statistics and leaderboards
 */

// Get stat leaders for a season
router.get('/leaders/:seasonId', PlayerStatsController.getStatLeaders);

// Get player stats for a season
router.get('/:playerId/:seasonId', PlayerStatsController.getPlayerStats);

// Update player stat (admin/testing)
router.post('/update', PlayerStatsController.updatePlayerStat);

// Batch update stats (admin/testing)
router.post('/batch-update', PlayerStatsController.batchUpdateStats);

export { router as playerStatsRouter };
