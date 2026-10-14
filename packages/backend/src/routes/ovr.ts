import { Router } from 'express';

import {
  calculateOVR,
  getAttributeImportance,
  calculateMatchup,
  sortDepthChart,
  analyzeDepthChart,
  processSeasonDevelopment,
  predictDevelopment,
  calculatePotential,
  getPlayerOVRAnalysis,
} from '@/controllers/ovrController/ovrController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const ovrRouter = Router();

/**
 * @route   POST /api/ovr/calculate
 * @desc    Calculate OVR for player attributes
 * @access  Public
 */
ovrRouter.post('/calculate', asyncHandler(calculateOVR));

/**
 * @route   GET /api/ovr/importance/:position
 * @desc    Get attribute importance for a position
 * @access  Public
 */
ovrRouter.get('/importance/:position', asyncHandler(getAttributeImportance));

/**
 * @route   GET /api/ovr/player/:playerId
 * @desc    One player's OVR analysis: the card's OVR and the attributes the game plays them with
 * @access  Public
 */
ovrRouter.get('/player/:playerId', asyncHandler(getPlayerOVRAnalysis));

/**
 * @route   POST /api/ovr/matchup
 * @desc    Calculate matchup between two players
 * @access  Public
 */
ovrRouter.post('/matchup', asyncHandler(calculateMatchup));

/**
 * @route   POST /api/ovr/depth-chart/sort
 * @desc    Sort players by OVR for depth chart
 * @access  Public
 */
ovrRouter.post('/depth-chart/sort', asyncHandler(sortDepthChart));

/**
 * @route   POST /api/ovr/depth-chart/analyze
 * @desc    Analyze depth chart quality
 * @access  Public
 */
ovrRouter.post('/depth-chart/analyze', asyncHandler(analyzeDepthChart));

/**
 * @route   POST /api/ovr/development/season
 * @desc    Process season development for a player
 * @access  Public
 */
ovrRouter.post('/development/season', asyncHandler(processSeasonDevelopment));

/**
 * @route   POST /api/ovr/development/predict
 * @desc    Predict future development
 * @access  Public
 */
ovrRouter.post('/development/predict', asyncHandler(predictDevelopment));

/**
 * @route   POST /api/ovr/development/potential
 * @desc    Calculate player potential
 * @access  Public
 */
ovrRouter.post('/development/potential', asyncHandler(calculatePotential));

export default ovrRouter;
