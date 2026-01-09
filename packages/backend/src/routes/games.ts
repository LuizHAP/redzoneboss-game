import { Router } from 'express';
import { GamesController } from '../controllers/gamesController';

const router = Router();

/**
 * Games Routes
 * Handles individual game operations and game data
 */

// Get individual game by ID
router.get('/:gameId', GamesController.getGameById);

// Get game with enhanced details (teams, stadium, etc.)
router.get('/:gameId/details', GamesController.getGameDetails);

export { router as gamesRouter };