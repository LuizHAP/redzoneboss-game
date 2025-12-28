import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import { getDatabase, initDatabase } from '../db/connection';
import { users, teams, stadiums } from '../db/schema';
import { NotFoundError, BadRequestError } from '../middleware/errorHandler';
import { ensureLocalUser, isUsernameAvailable } from '../services/userSyncService';

/**
 * Generate a unique ID using crypto
 */
function generateId(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * User Team Controller
 * Handles user-team association endpoints for the API
 */
export class UserTeamController {
  /**
   * Get a user's favorite team
   * @route GET /api/users/:userId/team
   */
  static getUserTeam = async (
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

      const { userId } = req.params;

      const user = await db
        .select({
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          favoriteTeamId: users.favoriteTeamId,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // If user has no favorite team
      if (!user[0].favoriteTeamId) {
        res.json({
          success: true,
          data: {
            user: {
              id: user[0].id,
              username: user[0].username,
              displayName: user[0].displayName,
            },
            favoriteTeam: null,
          },
        });
        return;
      }

      // Get the favorite team details
      const team = await db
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
          },
        })
        .from(teams)
        .leftJoin(stadiums, eq(teams.stadiumId, stadiums.id))
        .where(eq(teams.id, user[0].favoriteTeamId))
        .limit(1);

      res.json({
        success: true,
        data: {
          user: {
            id: user[0].id,
            username: user[0].username,
            displayName: user[0].displayName,
          },
          favoriteTeam: team.length > 0 ? team[0] : null,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Set a user's favorite team (create association)
   * @route POST /api/users/:userId/team
   */
  static setUserTeam = async (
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

      const { userId } = req.params;
      const { teamId } = req.body;

      if (!teamId) {
        throw BadRequestError('teamId is required in request body');
      }

      // Check if user exists
      const user = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Check if team exists
      const team = await db
        .select({ id: teams.id, name: teams.name, city: teams.city })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Update user's favorite team
      await db
        .update(users)
        .set({
          favoriteTeamId: teamId,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(users.id, userId));

      res.status(200).json({
        success: true,
        data: {
          message: 'User team association created successfully',
          userId,
          favoriteTeam: {
            id: team[0].id,
            name: team[0].name,
            city: team[0].city,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a user's favorite team
   * @route PUT /api/users/:userId/team
   */
  static updateUserTeam = async (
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

      const { userId } = req.params;
      const { teamId } = req.body;

      if (!teamId) {
        throw BadRequestError('teamId is required in request body');
      }

      // Check if user exists
      const user = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Check if team exists
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
        })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      if (team.length === 0) {
        throw NotFoundError(`Team with ID '${teamId}' not found`);
      }

      // Update user's favorite team
      await db
        .update(users)
        .set({
          favoriteTeamId: teamId,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(users.id, userId));

      res.json({
        success: true,
        data: {
          message: 'User team association updated successfully',
          userId,
          favoriteTeam: team[0],
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Remove a user's favorite team
   * @route DELETE /api/users/:userId/team
   */
  static removeUserTeam = async (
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

      const { userId } = req.params;

      // Check if user exists
      const user = await db
        .select({ id: users.id, favoriteTeamId: users.favoriteTeamId })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Remove user's favorite team
      await db
        .update(users)
        .set({
          favoriteTeamId: null,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(users.id, userId));

      res.json({
        success: true,
        data: {
          message: 'User team association removed successfully',
          userId,
          favoriteTeam: null,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Create a new user or return existing user
   * @route POST /api/users
   *
   * This endpoint is designed to handle demo/test user creation gracefully.
   * If a user with the same username already exists, it returns the existing user
   * instead of throwing an error, preventing repeated 400 errors.
   */
  static createUser = async (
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

      const { username, email, displayName, favoriteTeamId, id: providedId } = req.body;

      if (!username) {
        throw BadRequestError('username is required');
      }

      // Check if username already exists
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      if (existingUser.length > 0) {
        // Instead of throwing an error, return the existing user
        // This prevents repeated 400 errors for demo user creation attempts
        res.status(200).json({
          success: true,
          data: {
            message: 'User already exists',
            user: existingUser[0],
            existed: true,
          },
        });
        return;
      }

      // If a specific user ID is provided (for Supabase sync), check if it exists
      if (providedId) {
        const existingById = await db
          .select()
          .from(users)
          .where(eq(users.id, providedId))
          .limit(1);

        if (existingById.length > 0) {
          // Update the existing user if username is different
          if (existingById[0].username !== username) {
            const available = await isUsernameAvailable(username, providedId);
            if (available) {
              const now = new Date().toISOString();
              await db
                .update(users)
                .set({
                  username,
                  email: email || existingById[0].email,
                  displayName: displayName || existingById[0].displayName,
                  updatedAt: now,
                })
                .where(eq(users.id, providedId));
            }
          }

          const updatedUser = await db
            .select()
            .from(users)
            .where(eq(users.id, providedId))
            .limit(1);

          res.status(200).json({
            success: true,
            data: {
              message: 'User already exists',
              user: updatedUser[0],
              existed: true,
            },
          });
          return;
        }
      }

      // If teamId provided, verify it exists
      if (favoriteTeamId) {
        const team = await db
          .select({ id: teams.id })
          .from(teams)
          .where(eq(teams.id, favoriteTeamId))
          .limit(1);

        if (team.length === 0) {
          throw NotFoundError(`Team with ID '${favoriteTeamId}' not found`);
        }
      }

      // Use provided ID or generate a new one
      const userId = providedId || `user-${generateId()}`;
      const now = new Date().toISOString();

      await db.insert(users).values({
        id: userId,
        username,
        email: email || null,
        displayName: displayName || null,
        favoriteTeamId: favoriteTeamId || null,
        createdAt: now,
        updatedAt: now,
      });

      const newUser = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      res.status(201).json({
        success: true,
        data: {
          message: 'User created successfully',
          user: newUser[0],
          existed: false,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get user by ID
   * @route GET /api/users/:userId
   *
   * This endpoint automatically syncs with Supabase if the user doesn't exist locally.
   */
  static getUserById = async (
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

      const { userId } = req.params;

      // Try to ensure the user exists locally (syncing from Supabase if needed)
      const syncResult = await ensureLocalUser(userId);

      if (!syncResult.success || !syncResult.user) {
        throw NotFoundError(`User with ID '${userId}' not found. ${syncResult.error || 'Please ensure the user is authenticated.'}`);
      }

      res.json({
        success: true,
        data: syncResult.user,
        synced: syncResult.created,
      });
    } catch (error) {
      next(error);
    }
  };
}

export default UserTeamController;
