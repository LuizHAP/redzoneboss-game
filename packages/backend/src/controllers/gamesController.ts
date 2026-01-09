import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { getDatabase, initDatabase } from '../db/connection';
import { games, teams, stadiums } from '../db/schema';
import { NotFoundError } from '../middleware/errorHandler';

/**
 * Games Controller
 * Handles individual game operations and game data
 */
export class GamesController {
  /**
   * Get game by ID
   * @route GET /api/games/:gameId
   */
  static getGameById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { gameId } = req.params;

      // Get the game
      const gameResult = await db
        .select()
        .from(games)
        .where(eq(games.id, gameId))
        .limit(1);

      if (gameResult.length === 0) {
        throw NotFoundError(`Game with ID '${gameId}' not found`);
      }

      res.json({
        success: true,
        data: gameResult[0],
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get game with enhanced details (teams, stadium, etc.)
   * @route GET /api/games/:gameId/details
   */
  static getGameDetails = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { gameId } = req.params;

      // Get the game
      const gameResult = await db
        .select()
        .from(games)
        .where(eq(games.id, gameId))
        .limit(1);

      if (gameResult.length === 0) {
        throw NotFoundError(`Game with ID '${gameId}' not found`);
      }

      const game = gameResult[0];

      // Get team and stadium details
      const [homeTeam, awayTeam, stadium] = await Promise.all([
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, game.homeTeamId))
          .limit(1),
        db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, game.awayTeamId))
          .limit(1),
        db
          .select({
            id: stadiums.id,
            name: stadiums.name,
            city: stadiums.city,
          })
          .from(stadiums)
          .where(eq(stadiums.id, game.stadiumId))
          .limit(1),
      ]);

      res.json({
        success: true,
        data: {
          ...game,
          homeTeam: homeTeam[0] || null,
          awayTeam: awayTeam[0] || null,
          stadium: stadium[0] || null,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}