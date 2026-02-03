import { Router } from 'express';

import { PlayerDevelopmentController } from '@/controllers/playerDevelopmentController';

const router = Router();

/**
 * Player Development Routes
 * Handles player progression and development
 */

// Process end-of-season development for all players
router.post('/process/:seasonId', PlayerDevelopmentController.processSeasonDevelopment);

// Apply aging effects to all players
router.post('/aging/:seasonId', PlayerDevelopmentController.applyAgingEffects);

// Get player development history
router.get('/:playerId', PlayerDevelopmentController.getPlayerDevelopmentHistory);

export { router as playerDevelopmentRouter };
