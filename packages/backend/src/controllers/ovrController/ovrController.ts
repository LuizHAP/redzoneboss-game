import { players } from '@endzone/database/schema/schema';
import { playerDevelopmentService } from '@endzone/league/services/playerDevelopment/playerDevelopment';
import { playerOvrAnalysis } from '@endzone/league/services/playerOverallRating/playerOvrAnalysis';
import type { Position } from '@endzone/league/services/playerOverallRating/types';
import { eq } from 'drizzle-orm';
import type { Request, Response } from 'express';

import { getDatabase } from '@/db/connection';
import { NotFoundError } from '@/middleware/errorHandler';
import { depthChartService } from '@/services/depthChart/depthChart';
import { playerMatchupService } from '@/services/playerMatchup/playerMatchup';
import { playerOVRService } from '@/services/playerOverallRating/playerOverallRating';

/**
 * Calculate OVR for player attributes
 * @route POST /api/ovr/calculate
 */
export async function calculateOVR(req: Request, res: Response): Promise<void> {
  const { position, attributes } = req.body;

  if (!position || !attributes) {
    res.status(400).json({
      success: false,
      error: 'Position and attributes are required',
    });
    return;
  }

  const result = playerOVRService.calculateOVRWithBreakdown(position as Position, attributes);

  res.json({
    success: true,
    data: result,
  });
}

/**
 * One player's OVR analysis: the card's OVR and the attributes the game plays them with
 * @route GET /api/ovr/player/:playerId
 */
export async function getPlayerOVRAnalysis(req: Request, res: Response): Promise<void> {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  const playerId = req.params.playerId ?? '';
  const player = (await db.select().from(players).where(eq(players.id, playerId)).limit(1))[0];
  if (!player) throw NotFoundError(`Player with ID '${playerId}' not found`);

  res.json({ success: true, data: playerOvrAnalysis(player) });
}

/**
 * Get attribute importance for a position
 * @route GET /api/ovr/importance/:position
 */
export async function getAttributeImportance(req: Request, res: Response): Promise<void> {
  const { position } = req.params;

  const importance = playerOVRService.getAttributeImportance(position as Position);

  res.json({
    success: true,
    data: importance,
  });
}

/**
 * Calculate matchup between two players
 * @route POST /api/ovr/matchup
 */
export async function calculateMatchup(req: Request, res: Response): Promise<void> {
  const { offensivePlayer, defensivePlayer } = req.body;

  if (!offensivePlayer || !defensivePlayer) {
    res.status(400).json({
      success: false,
      error: 'Both offensive and defensive players are required',
    });
    return;
  }

  const analysis = playerMatchupService.analyzeMatchup(offensivePlayer, defensivePlayer);

  res.json({
    success: true,
    data: analysis,
  });
}

/**
 * Sort players by OVR for depth chart
 * @route POST /api/ovr/depth-chart/sort
 */
export async function sortDepthChart(req: Request, res: Response): Promise<void> {
  const { players } = req.body;

  if (!players || !Array.isArray(players)) {
    res.status(400).json({
      success: false,
      error: 'Players array is required',
    });
    return;
  }

  const sorted = depthChartService.sortByOVR(players);

  res.json({
    success: true,
    data: sorted,
  });
}

/**
 * Analyze depth chart quality
 * @route POST /api/ovr/depth-chart/analyze
 */
export async function analyzeDepthChart(req: Request, res: Response): Promise<void> {
  const { position, players, starterCount = 1 } = req.body;

  if (!position || !players || !Array.isArray(players)) {
    res.status(400).json({
      success: false,
      error: 'Position and players array are required',
    });
    return;
  }

  const analysis = depthChartService.analyzeDepthChart(position, players, starterCount);

  res.json({
    success: true,
    data: analysis,
  });
}

/**
 * Process season development for a player
 * @route POST /api/ovr/development/season
 */
export async function processSeasonDevelopment(req: Request, res: Response): Promise<void> {
  const { player, performance } = req.body;

  if (!player) {
    res.status(400).json({
      success: false,
      error: 'Player data is required',
    });
    return;
  }

  const result = playerDevelopmentService.processSeasonDevelopment(player, performance);

  res.json({
    success: true,
    data: result,
  });
}

/**
 * Predict future development
 * @route POST /api/ovr/development/predict
 */
export async function predictDevelopment(req: Request, res: Response): Promise<void> {
  const { player, yearsAhead = 5 } = req.body;

  if (!player) {
    res.status(400).json({
      success: false,
      error: 'Player data is required',
    });
    return;
  }

  const predictions = playerDevelopmentService.predictDevelopment(player, yearsAhead);

  res.json({
    success: true,
    data: predictions,
  });
}

/**
 * Calculate player potential
 * @route POST /api/ovr/development/potential
 */
export async function calculatePotential(req: Request, res: Response): Promise<void> {
  const { player } = req.body;

  if (!player) {
    res.status(400).json({
      success: false,
      error: 'Player data is required',
    });
    return;
  }

  const potential = playerDevelopmentService.calculatePotential(player);

  res.json({
    success: true,
    data: {
      currentOVR: player.overallRating,
      potential,
      roomToGrow: potential.potentialCeiling - player.overallRating,
    },
  });
}
