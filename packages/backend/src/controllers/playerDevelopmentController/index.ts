import { Request, Response, NextFunction } from 'express';
import { playerDevelopmentService } from '@/services/playerDevelopment';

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

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(seasonId);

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
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { seasonId } = req.params;

      await playerDevelopmentService.applyAgingEffects(seasonId);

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
      const seasons = (req.query.seasons as string)?.split(',') || [];

      const history = await playerDevelopmentService.getPlayerDevelopmentHistory(playerId, seasons);

      res.json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };
}
