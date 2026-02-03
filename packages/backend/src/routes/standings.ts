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
} from '@/controllers/standingsController';

export const standingsRouter = Router();

/**
 * @route   GET /api/standings
 * @desc    Get all standings grouped by division
 * @access  Public
 */
standingsRouter.get('/', getStandings);

/**
 * @route   GET /api/standings/seasons
 * @desc    Get all available seasons
 * @access  Public
 */
standingsRouter.get('/seasons', getSeasons);

/**
 * @route   GET /api/standings/rankings
 * @desc    Get league rankings (all teams sorted by record)
 * @access  Public
 */
standingsRouter.get('/rankings', getLeagueRankings);

/**
 * @route   GET /api/standings/team/:teamId/stats
 * @desc    Get team statistics
 * @access  Public
 */
standingsRouter.get('/team/:teamId/stats', getTeamStats);

/**
 * @route   GET /api/standings/team/:teamId/record
 * @desc    Get team record (wins, losses, ties)
 * @access  Public
 */
standingsRouter.get('/team/:teamId/record', getTeamRecord);

/**
 * @route   GET /api/standings/team/:teamId/games
 * @desc    Get team games with play information
 * @access  Public
 */
standingsRouter.get('/team/:teamId/games', getTeamGames);

/**
 * @route   GET /api/standings/game/:gameId/plays
 * @desc    Get plays for a specific game
 * @access  Public
 */
standingsRouter.get('/game/:gameId/plays', getGamePlays);

/**
 * @route   GET /api/standings/players/stats
 * @desc    Get player performance stats
 * @access  Public
 */
standingsRouter.get('/players/stats', getPlayerStats);

/**
 * @route   GET /api/standings/games
 * @desc    Get historical game records
 * @access  Public
 */
standingsRouter.get('/games', getGameRecords);

/**
 * @route   GET /api/standings/compare/:teamId1/:teamId2
 * @desc    Compare two teams head-to-head
 * @access  Public
 */
standingsRouter.get('/compare/:teamId1/:teamId2', compareTeams);

export default standingsRouter;
