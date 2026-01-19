import { Request, Response, NextFunction } from 'express';
import { playerStatsTrackerService } from '../services/playerStatsTracker';
import { NotFoundError } from '../middleware/errorHandler';

/**
 * Player Stats Controller
 * Handles player statistics endpoints
 */
export class PlayerStatsController {
  /**
   * Get top stat leaders for a season
   * @route GET /api/player-stats/leaders/:seasonId
   */
  static getStatLeaders = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { seasonId } = req.params;
      const limit = parseInt(req.query.limit as string) || 10;

      const leaders = await playerStatsTrackerService.getTopStatLeaders(seasonId, limit);

      res.json({
        success: true,
        data: leaders,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get player stats for a season
   * @route GET /api/player-stats/:playerId/:seasonId
   */
  static getPlayerStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId, seasonId } = req.params;

      const stats = await playerStatsTrackerService.getPlayerSeasonStats(playerId, seasonId);

      if (!stats) {
        throw NotFoundError('Player stats not found for this season');
      }

      // Calculate performance impact
      const impact = playerStatsTrackerService.calculateStatImpact(stats, stats.position);

      res.json({
        success: true,
        data: {
          stats,
          impact,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update player stat (for testing/admin)
   * @route POST /api/player-stats/update
   */
  static updatePlayerStat = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId, seasonId, statType, value } = req.body;

      await playerStatsTrackerService.updateStat(playerId, seasonId, statType, value);

      res.json({
        success: true,
        message: 'Stat updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Batch update player stats (for testing/admin)
   * @route POST /api/player-stats/batch-update
   */
  static batchUpdateStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { playerId, seasonId, updates } = req.body;

      await playerStatsTrackerService.batchUpdateStats(playerId, seasonId, updates);

      res.json({
        success: true,
        message: 'Stats updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
