import { Router } from 'express';

import {
  getGameById,
  getGameDetails,
  getGamePlays,
} from '@/controllers/gamesController/gamesController';
import { asyncHandler } from '@/middleware/asyncHandler';

const router = Router();

/**
 * Games Routes
 * Handles individual game operations and game data
 */

// Get individual game by ID
router.get('/:gameId', asyncHandler(getGameById));

// Get game with enhanced details (teams, stadium, etc.)
router.get('/:gameId/details', asyncHandler(getGameDetails));

// Get play-by-play for a game
router.get('/:gameId/plays', asyncHandler(getGamePlays));

export { router as gamesRouter };
