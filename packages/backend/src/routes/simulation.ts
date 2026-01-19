/**
 * Simulation Routes
 *
 * API endpoints for game simulation operations.
 */

import { Router, Request, Response } from 'express';
import { simulationService, recalculateSeasonStats } from '../simulation/SimulationService';

const router = Router();

/**
 * POST /api/simulation/game/:gameId
 * Simulate a single game
 */
router.post('/game/:gameId', async (req: Request, res: Response) => {
  try {
    const { gameId } = req.params;
    const { detailed = true, seed } = req.body;

    const result = detailed
      ? await simulationService.simulateGame(gameId, { seed })
      : await simulationService.simulateGameQuick(gameId, seed);

    res.json({
      success: true,
      data: {
        gameId: result.gameId,
        finalScore: result.finalScore,
        homeTeamStats: result.homeTeamStats,
        awayTeamStats: result.awayTeamStats,
        duration: result.duration,
        playCount: result.plays.length,
        scoringPlays: result.scoringPlays,
      },
    });
  } catch (error) {
    console.error('Simulation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Simulation failed',
    });
  }
});

/**
 * POST /api/simulation/week
 * Simulate all games for a week
 */
router.post('/week', async (req: Request, res: Response) => {
  try {
    const { seasonId, week } = req.body;

    if (!seasonId || !week) {
      return res.status(400).json({
        success: false,
        error: 'seasonId and week are required',
      });
    }

    const results = await simulationService.simulateWeek(seasonId, week);

    return res.json({
      success: true,
      data: {
        gamesSimulated: results.length,
        results: results.map((r) => ({
          gameId: r.gameId,
          homeTeamId: r.homeTeamId,
          awayTeamId: r.awayTeamId,
          finalScore: r.finalScore,
          duration: r.duration,
        })),
      },
    });
  } catch (error) {
    console.error('Week simulation error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Week simulation failed',
    });
  }
});

/**
 * POST /api/simulation/games
 * Simulate multiple specific games
 */
router.post('/games', async (req: Request, res: Response) => {
  try {
    const { gameIds } = req.body;

    if (!gameIds || !Array.isArray(gameIds)) {
      return res.status(400).json({
        success: false,
        error: 'gameIds array is required',
      });
    }

    const results = await simulationService.simulateGames(gameIds);

    return res.json({
      success: true,
      data: {
        gamesSimulated: results.length,
        results: results.map((r) => ({
          gameId: r.gameId,
          homeTeamId: r.homeTeamId,
          awayTeamId: r.awayTeamId,
          finalScore: r.finalScore,
        })),
      },
    });
  } catch (error) {
    console.error('Games simulation error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Games simulation failed',
    });
  }
});

/**
 * GET /api/simulation/preview/:gameId
 * Get a preview/prediction for a game without simulating
 */
router.get('/preview/:gameId', async (req: Request, res: Response) => {
  try {
    const { gameId } = req.params;

    // Run a quick simulation without saving
    const result = await simulationService.simulateGame(gameId, {
      config: {
        enableDetailedLogging: false,
        simulationSpeed: 'instant',
      },
    });

    // Don't save the result, just return the prediction
    res.json({
      success: true,
      data: {
        gameId,
        predictedScore: result.finalScore,
        homeWinProbability: result.finalScore.home > result.finalScore.away ? 0.6 : 0.4,
        keyMatchups: [],
      },
    });
  } catch (error) {
    console.error('Preview error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Preview failed',
    });
  }
});

/**
 * POST /api/simulation/recalculate-stats
 * Recalculate season team stats based on completed games
 */
router.post('/recalculate-stats', async (req: Request, res: Response) => {
  try {
    const { seasonId } = req.body;

    if (!seasonId) {
      return res.status(400).json({
        success: false,
        error: 'seasonId is required',
      });
    }

    await recalculateSeasonStats(seasonId);

    return res.json({
      success: true,
      data: {
        message: `Stats recalculated for season ${seasonId}`,
      },
    });
  } catch (error) {
    console.error('Recalculate stats error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Recalculate stats failed',
    });
  }
});

export default router;
