/**
 * Simulation Routes
 *
 * API endpoints for game simulation operations.
 */

import { Router, Request, Response } from 'express';

import { asyncHandler } from '@/middleware/asyncHandler';
import { backgroundGameSimulation } from '@/services/backgroundGameSimulation/backgroundGameSimulation';
import { simulationService, recalculateSeasonStats } from '@/simulation/simulationService';

const router = Router();

/**
 * POST /api/simulation/game/:gameId
 * Simulate a single game
 */
router.post(
  '/game/:gameId',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const gameId = req.params.gameId;
      if (gameId === undefined || gameId === '') {
        res.status(400).json({ success: false, error: 'gameId is required' });
        return;
      }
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
  })
);

/**
 * POST /api/simulation/week
 * Simulate all games for a week
 */
router.post(
  '/week',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const { seasonId, week } = req.body;

      if (!seasonId || !week) {
        res.status(400).json({
          success: false,
          error: 'seasonId and week are required',
        });
        return;
      }

      const results = await simulationService.simulateWeek(seasonId, week);

      res.json({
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
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Week simulation failed',
      });
    }
  })
);

/**
 * POST /api/simulation/games
 * Simulate multiple specific games
 */
router.post(
  '/games',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const { gameIds } = req.body;

      if (!gameIds || !Array.isArray(gameIds)) {
        res.status(400).json({
          success: false,
          error: 'gameIds array is required',
        });
        return;
      }

      const results = await simulationService.simulateGames(gameIds);

      res.json({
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
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Games simulation failed',
      });
    }
  })
);

/**
 * GET /api/simulation/preview/:gameId
 * Get a preview/prediction for a game without simulating
 */
router.get(
  '/preview/:gameId',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const gameId = req.params.gameId;
      if (gameId === undefined || gameId === '') {
        res.status(400).json({ success: false, error: 'gameId is required' });
        return;
      }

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
  })
);

/**
 * POST /api/simulation/recalculate-stats
 * Recalculate season team stats based on completed games
 */
router.post(
  '/recalculate-stats',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const { seasonId } = req.body;

      if (!seasonId) {
        res.status(400).json({
          success: false,
          error: 'seasonId is required',
        });
        return;
      }

      await recalculateSeasonStats(seasonId);

      res.json({
        success: true,
        data: {
          message: `Stats recalculated for season ${seasonId}`,
        },
      });
    } catch (error) {
      console.error('Recalculate stats error:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Recalculate stats failed',
      });
    }
  })
);

/**
 * POST /api/simulation/game/:gameId/kickoff
 * Opens a live game with the kickoff to the team the coin toss gave the ball
 */
router.post(
  '/game/:gameId/kickoff',
  asyncHandler(async (req: Request, res: Response) => {
    const gameId = req.params.gameId;
    const { receivingTeam } = req.body;
    if (gameId === undefined || gameId === '') {
      res.status(400).json({ success: false, error: 'gameId is required' });
      return;
    }
    if (receivingTeam !== 'home' && receivingTeam !== 'away') {
      res.status(400).json({ success: false, error: 'receivingTeam must be home or away' });
      return;
    }
    try {
      const data = await backgroundGameSimulation.executeLiveOpeningKickoff(gameId, receivingTeam);
      res.json({ success: true, data });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Kickoff failed';
      res.status(message === 'Game has already kicked off' ? 409 : 500).json({
        success: false,
        error: message,
      });
    }
  })
);

/**
 * POST /api/simulation/game/:gameId/play
 * Execute a single play for a live game (Flow #2: Live Game Play)
 * This endpoint allows the frontend to execute plays using the NFL-realistic backend engine
 */
router.post(
  '/game/:gameId/play',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const gameId = req.params.gameId;
      if (gameId === undefined || gameId === '') {
        res.status(400).json({ success: false, error: 'gameId is required' });
        return;
      }
      const { playType, tacticalDecision } = req.body;

      // Validate playType
      const validPlayTypes = [
        'run',
        'pass',
        'punt',
        'field_goal',
        'kickoff',
        'extra_point',
        'two_point_conversion',
        'kneel',
        'spike',
        // The server calls the play by down, distance and score.
        'auto',
      ];
      if (!playType || !validPlayTypes.includes(playType)) {
        res.status(400).json({
          success: false,
          error: `Invalid playType. Must be one of: ${validPlayTypes.join(', ')}`,
        });
        return;
      }

      // Validate tacticalDecision if provided
      if (tacticalDecision && !['punt', 'field_goal', 'go_for_it'].includes(tacticalDecision)) {
        res.status(400).json({
          success: false,
          error: `Invalid tacticalDecision. Must be one of: punt, field_goal, go_for_it`,
        });
        return;
      }

      // Execute the play using the background game simulation service
      const result = await backgroundGameSimulation.executeLivePlay(
        gameId,
        playType as
          | 'run'
          | 'pass'
          | 'punt'
          | 'field_goal'
          | 'kickoff'
          | 'extra_point'
          | 'two_point_conversion'
          | 'kneel'
          | 'spike'
          | 'auto',
        tacticalDecision as 'punt' | 'field_goal' | 'go_for_it' | undefined
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Live play execution error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Play execution failed';
      const isGameOver =
        errorMessage === 'Game is over' || errorMessage === 'Game is already completed';

      res.status(isGameOver ? 400 : 500).json({
        success: false,
        error: errorMessage,
        isGameOver: isGameOver || undefined,
      });
    }
  })
);

/**
 * POST /api/simulation/game/:gameId/finish
 * Plays the rest of a live game on the server, which calls every play, and returns how it ended
 */
router.post(
  '/game/:gameId/finish',
  asyncHandler(async (req: Request, res: Response) => {
    const gameId = req.params.gameId;
    if (gameId === undefined || gameId === '') {
      res.status(400).json({ success: false, error: 'gameId is required' });
      return;
    }
    const gameState = await backgroundGameSimulation.finishLiveGame(gameId);
    res.json({ success: true, data: { gameState } });
  })
);

export default router;
