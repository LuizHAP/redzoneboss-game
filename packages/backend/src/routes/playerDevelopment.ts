import { Router } from 'express';

import { PlayerDevelopmentController } from '@/controllers/playerDevelopmentController/playerDevelopmentController';
import { asyncHandler } from '@/middleware/asyncHandler';

const router = Router();

/**
 * Player Development Routes
 * Handles player progression and development
 */

// Process end-of-season development for all players
router.post(
  '/process/:seasonId',
  asyncHandler(PlayerDevelopmentController.processSeasonDevelopment)
);

// Apply aging effects to all players
router.post('/aging/:seasonId', asyncHandler(PlayerDevelopmentController.applyAgingEffects));

// Get player development history
router.get('/:playerId', asyncHandler(PlayerDevelopmentController.getPlayerDevelopmentHistory));

export { router as playerDevelopmentRouter };
