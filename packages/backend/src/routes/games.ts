import { Router } from 'express';

import { getGameById, getGameDetails, getGamePlays } from '@/controllers/gamesController';

const router = Router();

/**
 * Games Routes
 * Handles individual game operations and game data
 */

// Get individual game by ID
router.get('/:gameId', getGameById);

// Get game with enhanced details (teams, stadium, etc.)
router.get('/:gameId/details', getGameDetails);

// Get play-by-play for a game
router.get('/:gameId/plays', getGamePlays);

export { router as gamesRouter };