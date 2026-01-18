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
} from '../controllers/ovrController';

export const ovrRouter = Router();

/**
 * @route   POST /api/ovr/calculate
 * @desc    Calculate OVR for player attributes
 * @access  Public
 */
ovrRouter.post('/calculate', calculateOVR);

/**
 * @route   GET /api/ovr/importance/:position
 * @desc    Get attribute importance for a position
 * @access  Public
 */
ovrRouter.get('/importance/:position', getAttributeImportance);

/**
 * @route   POST /api/ovr/matchup
 * @desc    Calculate matchup between two players
 * @access  Public
 */
ovrRouter.post('/matchup', calculateMatchup);

/**
 * @route   POST /api/ovr/depth-chart/sort
 * @desc    Sort players by OVR for depth chart
 * @access  Public
 */
ovrRouter.post('/depth-chart/sort', sortDepthChart);

/**
 * @route   POST /api/ovr/depth-chart/analyze
 * @desc    Analyze depth chart quality
 * @access  Public
 */
ovrRouter.post('/depth-chart/analyze', analyzeDepthChart);

/**
 * @route   POST /api/ovr/development/season
 * @desc    Process season development for a player
 * @access  Public
 */
ovrRouter.post('/development/season', processSeasonDevelopment);

/**
 * @route   POST /api/ovr/development/predict
 * @desc    Predict future development
 * @access  Public
 */
ovrRouter.post('/development/predict', predictDevelopment);

/**
 * @route   POST /api/ovr/development/potential
 * @desc    Calculate player potential
 * @access  Public
 */
ovrRouter.post('/development/potential', calculatePotential);

export default ovrRouter;
