import { playerDevelopmentService } from '@endzone/league/services/playerDevelopment/playerDevelopment';
import { Request, Response, NextFunction } from 'express';

import { requireDatabase } from '@/db/connection';

/**
 * Player Development Controller
 * Handles player development endpoints
 */
export class PlayerDevelopmentController {
  /**
   * Process end-of-season development
   * @route POST /api/player-development/process/:seasonId
   */
  static processSeasonDevelopment = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { seasonId } = req.params;
      if (!seasonId) {
        res.status(400).json({ success: false, error: 'Season ID is required' });
        return;
      }

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        seasonId as string
      );

      res.json({
        success: true,
        data: summary,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Apply aging effects
   * @route POST /api/player-development/aging/:seasonId
   */
  static applyAgingEffects = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await playerDevelopmentService.applyAgingEffects(requireDatabase());

      res.json({
        success: true,
        message: 'Aging effects applied successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get player development history
   * @route GET /api/player-development/:playerId
   */
  static getPlayerDevelopmentHistory = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId } = req.params;
      if (!playerId) {
        res.status(400).json({ success: false, error: 'Player ID is required' });
        return;
      }
      const seasons = (req.query.seasons as string)?.split(',') || [];

      const history = await playerDevelopmentService.getPlayerDevelopmentHistory(
        requireDatabase(),
        playerId as string,
        seasons
      );

      res.json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };
}
