import type { Request, Response } from 'express';
import { playerOVRService } from '../services/playerOverallRating';
import { playerMatchupService } from '../services/playerMatchup';
import { depthChartService } from '../services/depthChart';
import { playerDevelopmentService } from '../services/playerDevelopment';
import type { Position } from '../services/playerOverallRating/types';

/**
 * Calculate OVR for player attributes
 * POST /api/ovr/calculate
 */
export async function calculateOVR(req: Request, res: Response) {
  try {
    const { position, attributes } = req.body;

    if (!position || !attributes) {
      return res.status(400).json({
        success: false,
        error: 'Position and attributes are required',
      });
    }

    const result = playerOVRService.calculateOVRWithBreakdown(
      position as Position,
      attributes
    );

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Calculate OVR error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate OVR',
    });
  }
}

/**
 * Get attribute importance for a position
 * GET /api/ovr/importance/:position
 */
export async function getAttributeImportance(req: Request, res: Response) {
  try {
    const { position } = req.params;

    const importance = playerOVRService.getAttributeImportance(
      position as Position
    );

    return res.json({
      success: true,
      data: importance,
    });
  } catch (error) {
    console.error('Get attribute importance error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to get attribute importance',
    });
  }
}

/**
 * Calculate matchup between two players
 * POST /api/ovr/matchup
 */
export async function calculateMatchup(req: Request, res: Response) {
  try {
    const { offensivePlayer, defensivePlayer } = req.body;

    if (!offensivePlayer || !defensivePlayer) {
      return res.status(400).json({
        success: false,
        error: 'Both offensive and defensive players are required',
      });
    }

    const analysis = playerMatchupService.analyzeMatchup(
      offensivePlayer,
      defensivePlayer
    );

    return res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('Calculate matchup error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate matchup',
    });
  }
}

/**
 * Sort players by OVR for depth chart
 * POST /api/ovr/depth-chart/sort
 */
export async function sortDepthChart(req: Request, res: Response) {
  try {
    const { players } = req.body;

    if (!players || !Array.isArray(players)) {
      return res.status(400).json({
        success: false,
        error: 'Players array is required',
      });
    }

    const sorted = depthChartService.sortByOVR(players);

    return res.json({
      success: true,
      data: sorted,
    });
  } catch (error) {
    console.error('Sort depth chart error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to sort depth chart',
    });
  }
}

/**
 * Analyze depth chart quality
 * POST /api/ovr/depth-chart/analyze
 */
export async function analyzeDepthChart(req: Request, res: Response) {
  try {
    const { position, players, starterCount = 1 } = req.body;

    if (!position || !players || !Array.isArray(players)) {
      return res.status(400).json({
        success: false,
        error: 'Position and players array are required',
      });
    }

    const analysis = depthChartService.analyzeDepthChart(
      position,
      players,
      starterCount
    );

    return res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('Analyze depth chart error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to analyze depth chart',
    });
  }
}

/**
 * Process season development for a player
 * POST /api/ovr/development/season
 */
export async function processSeasonDevelopment(req: Request, res: Response) {
  try {
    const { player, performance } = req.body;

    if (!player) {
      return res.status(400).json({
        success: false,
        error: 'Player data is required',
      });
    }

    const result = playerDevelopmentService.processPlayerSeasonDevelopment(
      player,
      performance
    );

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Process season development error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process season development',
    });
  }
}

/**
 * Predict future development
 * POST /api/ovr/development/predict
 */
export async function predictDevelopment(req: Request, res: Response) {
  try {
    const { player, yearsAhead = 5 } = req.body;

    if (!player) {
      return res.status(400).json({
        success: false,
        error: 'Player data is required',
      });
    }

    const predictions = playerDevelopmentService.predictDevelopment(
      player,
      yearsAhead
    );

    return res.json({
      success: true,
      data: predictions,
    });
  } catch (error) {
    console.error('Predict development error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to predict development',
    });
  }
}

/**
 * Calculate player potential
 * POST /api/ovr/development/potential
 */
export async function calculatePotential(req: Request, res: Response) {
  try {
    const { player } = req.body;

    if (!player) {
      return res.status(400).json({
        success: false,
        error: 'Player data is required',
      });
    }

    const potential = playerDevelopmentService.calculatePotential(player);

    return res.json({
      success: true,
      data: {
        currentOVR: player.overallRating,
        potential,
        roomToGrow: potential.potentialCeiling - player.overallRating,
      },
    });
  } catch (error) {
    console.error('Calculate potential error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate potential',
    });
  }
}
