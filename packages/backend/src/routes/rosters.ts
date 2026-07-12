import { Router } from 'express';

import {
  getFreeAgents,
  getTeamRoster,
  getTeamLineup,
  updateTeamLineup,
  getSalaryCap,
  updatePlayerStatus,
  signPlayer,
  releasePlayer,
  tradePlayer,
} from '@/controllers/rosterController/rosterController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const rostersRouter = Router();

/**
 * @route   GET /api/rosters/free-agents
 * @desc    Get all free agent players
 * @access  Public
 * @query   position - Optional filter by position (e.g., QB, WR, RB)
 */
rostersRouter.get('/free-agents', asyncHandler(getFreeAgents));

/**
 * @route   GET /api/rosters/:teamId
 * @desc    Get full team roster with salary cap information
 * @access  Public
 */
rostersRouter.get('/:teamId', asyncHandler(getTeamRoster));

/**
 * @route   GET /api/rosters/:teamId/lineup
 * @desc    Get team lineup (starters and depth chart)
 * @access  Public
 */
rostersRouter.get('/:teamId/lineup', asyncHandler(getTeamLineup));

/**
 * @route   PUT /api/rosters/:teamId/lineup
 * @desc    Update team lineup (set starters and depth chart positions)
 * @access  Public
 * @body    { starterIds?: string[], depthChart?: { [playerId]: number } }
 */
rostersRouter.put('/:teamId/lineup', asyncHandler(updateTeamLineup));

/**
 * @route   GET /api/rosters/:teamId/salary-cap
 * @desc    Get detailed salary cap information for a team
 * @access  Public
 */
rostersRouter.get('/:teamId/salary-cap', asyncHandler(getSalaryCap));

/**
 * @route   PUT /api/rosters/:teamId/players/:playerId/status
 * @desc    Update a player's status (active, inactive, IR, practice squad)
 * @access  Public
 * @body    { status: 'active' | 'inactive' | 'injured_reserve' | 'practice_squad' | 'free_agent' | 'suspended' }
 */
rostersRouter.put('/:teamId/players/:playerId/status', asyncHandler(updatePlayerStatus));

/**
 * @route   POST /api/rosters/:teamId/transactions/sign
 * @desc    Sign a free agent to the team
 * @access  Public
 * @body    { playerId: string, salary: number, contractYears: number }
 */
rostersRouter.post('/:teamId/transactions/sign', asyncHandler(signPlayer));

/**
 * @route   POST /api/rosters/:teamId/transactions/release
 * @desc    Release a player from the team (make them a free agent)
 * @access  Public
 * @body    { playerId: string }
 */
rostersRouter.post('/:teamId/transactions/release', asyncHandler(releasePlayer));

/**
 * @route   POST /api/rosters/:teamId/transactions/trade
 * @desc    Execute a trade between two teams
 * @access  Public
 * @body    { targetTeamId: string, outgoingPlayerIds: string[], incomingPlayerIds: string[] }
 */
rostersRouter.post('/:teamId/transactions/trade', asyncHandler(tradePlayer));

export default rostersRouter;
