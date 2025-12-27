import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { getDatabase, initDatabase } from '../db/connection';
import { teams, stadiums, players } from '../db/schema';
import { NotFoundError } from '../middleware/errorHandler';

/**
 * Franchise Controller
 * Handles franchise/team related endpoints for the API
 */
export class FranchiseController {
  /**
   * Get all franchises (teams)
   * @route GET /api/franchises
   */
  static getAllFranchises = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const allTeams = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
          conference: teams.conference,
          division: teams.division,
          logoUrl: teams.logoUrl,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          stadiumId: teams.stadiumId,
        })
        .from(teams)
        .orderBy(teams.conference, teams.division, teams.name);

      res.json({
        success: true,
        data: {
          franchises: allTeams,
          count: allTeams.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get a single franchise by ID with stadium details
   * @route GET /api/franchises/:id
   */
  static getFranchiseById = async (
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

      const { id } = req.params;

      const result = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
          conference: teams.conference,
          division: teams.division,
          logoUrl: teams.logoUrl,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          stadiumId: teams.stadiumId,
          stadium: {
            id: stadiums.id,
            name: stadiums.name,
            city: stadiums.city,
            state: stadiums.state,
            capacity: stadiums.capacity,
            surfaceType: stadiums.surfaceType,
            roofType: stadiums.roofType,
          },
        })
        .from(teams)
        .leftJoin(stadiums, eq(teams.stadiumId, stadiums.id))
        .where(eq(teams.id, id))
        .limit(1);

      if (result.length === 0) {
        throw NotFoundError(`Franchise with ID '${id}' not found`);
      }

      res.json({
        success: true,
        data: result[0],
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get stadium information for a franchise
   * @route GET /api/franchises/:id/stadium
   */
  static getFranchiseStadium = async (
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

      const { id } = req.params;

      // First get the team to find stadium ID
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          stadiumId: teams.stadiumId,
        })
        .from(teams)
        .where(eq(teams.id, id))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Franchise with ID '${id}' not found`);
      }

      // Get stadium details
      const stadium = await db
        .select()
        .from(stadiums)
        .where(eq(stadiums.id, team[0].stadiumId))
        .limit(1);

      if (stadium.length === 0) {
        throw NotFoundError(`Stadium not found for franchise '${id}'`);
      }

      res.json({
        success: true,
        data: {
          franchise: {
            id: team[0].id,
            name: team[0].name,
          },
          stadium: stadium[0],
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get roster for a franchise
   * @route GET /api/franchises/:id/roster
   */
  static getFranchiseRoster = async (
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

      const { id } = req.params;

      // First verify the team exists
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
        })
        .from(teams)
        .where(eq(teams.id, id))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Franchise with ID '${id}' not found`);
      }

      // Get players for this team
      const roster = await db
        .select({
          id: players.id,
          firstName: players.firstName,
          lastName: players.lastName,
          position: players.position,
          number: players.number,
          age: players.age,
          height: players.height,
          weight: players.weight,
          college: players.college,
          experience: players.experience,
          overallRating: players.overallRating,
          salary: players.salary,
          contractYears: players.contractYears,
        })
        .from(players)
        .where(eq(players.teamId, id))
        .orderBy(players.position, players.lastName);

      res.json({
        success: true,
        data: {
          franchise: team[0],
          roster,
          count: roster.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get all stadiums
   * @route GET /api/stadiums
   */
  static getAllStadiums = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase();

      if (!db) {
        throw new Error('Database not initialized');
      }

      const allStadiums = await db
        .select()
        .from(stadiums)
        .orderBy(stadiums.name);

      res.json({
        success: true,
        data: {
          stadiums: allStadiums,
          count: allStadiums.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get a single stadium by ID
   * @route GET /api/stadiums/:id
   */
  static getStadiumById = async (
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

      const { id } = req.params;

      const stadium = await db
        .select()
        .from(stadiums)
        .where(eq(stadiums.id, id))
        .limit(1);

      if (stadium.length === 0) {
        throw NotFoundError(`Stadium with ID '${id}' not found`);
      }

      // Also get the team(s) that play in this stadium
      const teamsInStadium = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
        })
        .from(teams)
        .where(eq(teams.stadiumId, id));

      res.json({
        success: true,
        data: {
          stadium: stadium[0],
          teams: teamsInStadium,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default FranchiseController;
