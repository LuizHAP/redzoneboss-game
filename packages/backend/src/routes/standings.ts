import { Router } from 'express';

import {
  getStandings,
  getSeasons,
  getLeagueRankings,
  getTeamStats,
  getTeamRecord,
  getTeamGames,
  getGamePlays,
  getPlayerStats,
  getGameRecords,
  compareTeams,
} from '@/controllers/standingsController/standingsController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const standingsRouter = Router();

/**
 * @route   GET /api/standings
 * @desc    Get all standings grouped by division
 * @access  Public
 */
standingsRouter.get('/', asyncHandler(getStandings));

/**
 * @route   GET /api/standings/seasons
 * @desc    Get all available seasons
 * @access  Public
 */
standingsRouter.get('/seasons', asyncHandler(getSeasons));

/**
 * @route   GET /api/standings/rankings
 * @desc    Get league rankings (all teams sorted by record)
 * @access  Public
 */
standingsRouter.get('/rankings', asyncHandler(getLeagueRankings));

/**
 * @route   GET /api/standings/team/:teamId/stats
 * @desc    Get team statistics
 * @access  Public
 */
standingsRouter.get('/team/:teamId/stats', asyncHandler(getTeamStats));

/**
 * @route   GET /api/standings/team/:teamId/record
 * @desc    Get team record (wins, losses, ties)
 * @access  Public
 */
standingsRouter.get('/team/:teamId/record', asyncHandler(getTeamRecord));

/**
 * @route   GET /api/standings/team/:teamId/games
 * @desc    Get team games with play information
 * @access  Public
 */
standingsRouter.get('/team/:teamId/games', asyncHandler(getTeamGames));

/**
 * @route   GET /api/standings/game/:gameId/plays
 * @desc    Get plays for a specific game
 * @access  Public
 */
standingsRouter.get('/game/:gameId/plays', asyncHandler(getGamePlays));

/**
 * @route   GET /api/standings/players/stats
 * @desc    Get player performance stats
 * @access  Public
 */
standingsRouter.get('/players/stats', asyncHandler(getPlayerStats));

/**
 * @route   GET /api/standings/games
 * @desc    Get historical game records
 * @access  Public
 */
standingsRouter.get('/games', asyncHandler(getGameRecords));

/**
 * @route   GET /api/standings/compare/:teamId1/:teamId2
 * @desc    Compare two teams head-to-head
 * @access  Public
 */
standingsRouter.get('/compare/:teamId1/:teamId2', asyncHandler(compareTeams));

export default standingsRouter;
