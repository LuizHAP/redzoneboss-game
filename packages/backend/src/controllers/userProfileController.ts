import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import { getDatabase, initDatabase } from '../db/connection';
import { users, userSettings, teams, stadiums } from '../db/schema';
import { NotFoundError, BadRequestError } from '../middleware/errorHandler';
import { ensureLocalUser, ensureUserSettings, isUsernameAvailable } from '../services/userSyncService';

/**
 * Generate a unique ID using crypto
 */
function generateId(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * User Profile Controller
 * Handles user profile and settings management endpoints
 */
export class UserProfileController {
  /**
   * Get user profile with settings
   * @route GET /api/users/:userId/profile
   */
  static getProfile = async (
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

      // Ensure user settings exist
      await ensureUserSettings(userId);

      // Get fresh user data
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Get user settings
      const settings = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      // Get favorite team details if exists
      let favoriteTeam = null;
      if (user[0].favoriteTeamId) {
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

        if (team.length > 0) {
          favoriteTeam = team[0];
        }
      }

      res.json({
        success: true,
        data: {
          user: {
            id: user[0].id,
            username: user[0].username,
            email: user[0].email,
            displayName: user[0].displayName,
            avatarUrl: user[0].avatarUrl,
            createdAt: user[0].createdAt,
            updatedAt: user[0].updatedAt,
            lastLoginAt: user[0].lastLoginAt,
          },
          favoriteTeam,
          settings: settings.length > 0 ? {
            theme: settings[0].theme,
            soundEnabled: settings[0].soundEnabled,
            notificationsEnabled: settings[0].notificationsEnabled,
            autoSaveEnabled: settings[0].autoSaveEnabled,
            difficultyLevel: settings[0].difficultyLevel,
            gameSpeed: settings[0].gameSpeed,
          } : null,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update user profile
   * @route PUT /api/users/:userId/profile
   */
  static updateProfile = async (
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
      const { username, email, displayName, avatarUrl } = req.body;

      // Check if user exists
      const existingUser = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (existingUser.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // If username is being changed, check if it's already taken
      if (username) {
        const available = await isUsernameAvailable(username, userId);
        if (!available) {
          throw BadRequestError(`Username '${username}' is already taken`);
        }
      }

      // Build update object with only provided fields
      const updateData: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
      };

      if (username !== undefined) updateData.username = username;
      if (email !== undefined) updateData.email = email;
      if (displayName !== undefined) updateData.displayName = displayName;
      if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

      // Update user
      await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId));

      // Fetch updated user
      const updatedUser = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      res.json({
        success: true,
        data: {
          message: 'Profile updated successfully',
          user: {
            id: updatedUser[0].id,
            username: updatedUser[0].username,
            email: updatedUser[0].email,
            displayName: updatedUser[0].displayName,
            avatarUrl: updatedUser[0].avatarUrl,
            createdAt: updatedUser[0].createdAt,
            updatedAt: updatedUser[0].updatedAt,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get user settings
   * @route GET /api/users/:userId/settings
   */
  static getSettings = async (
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
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Get settings
      const settings = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      if (settings.length === 0) {
        // Return default settings if none exist
        res.json({
          success: true,
          data: {
            userId,
            theme: 'system',
            soundEnabled: true,
            notificationsEnabled: true,
            autoSaveEnabled: true,
            difficultyLevel: 'pro',
            gameSpeed: 'normal',
          },
        });
        return;
      }

      res.json({
        success: true,
        data: {
          userId: settings[0].userId,
          theme: settings[0].theme,
          soundEnabled: settings[0].soundEnabled,
          notificationsEnabled: settings[0].notificationsEnabled,
          autoSaveEnabled: settings[0].autoSaveEnabled,
          difficultyLevel: settings[0].difficultyLevel,
          gameSpeed: settings[0].gameSpeed,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update user settings (creates if doesn't exist)
   * @route PUT /api/users/:userId/settings
   */
  static updateSettings = async (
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
      const {
        theme,
        soundEnabled,
        notificationsEnabled,
        autoSaveEnabled,
        difficultyLevel,
        gameSpeed,
      } = req.body;

      // Validate enum values
      const validThemes = ['light', 'dark', 'system'];
      const validDifficulties = ['rookie', 'pro', 'all_pro', 'all_madden'];
      const validSpeeds = ['slow', 'normal', 'fast'];

      if (theme && !validThemes.includes(theme)) {
        throw BadRequestError(`Invalid theme. Must be one of: ${validThemes.join(', ')}`);
      }

      if (difficultyLevel && !validDifficulties.includes(difficultyLevel)) {
        throw BadRequestError(`Invalid difficulty level. Must be one of: ${validDifficulties.join(', ')}`);
      }

      if (gameSpeed && !validSpeeds.includes(gameSpeed)) {
        throw BadRequestError(`Invalid game speed. Must be one of: ${validSpeeds.join(', ')}`);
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

      // Check if settings exist
      const existingSettings = await db
        .select({ id: userSettings.id })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      const now = new Date().toISOString();

      if (existingSettings.length === 0) {
        // Create new settings
        const settingsId = `settings-${generateId()}`;
        await db.insert(userSettings).values({
          id: settingsId,
          userId,
          theme: theme || 'system',
          soundEnabled: soundEnabled ?? true,
          notificationsEnabled: notificationsEnabled ?? true,
          autoSaveEnabled: autoSaveEnabled ?? true,
          difficultyLevel: difficultyLevel || 'pro',
          gameSpeed: gameSpeed || 'normal',
          createdAt: now,
          updatedAt: now,
        });
      } else {
        // Update existing settings
        const updateData: Record<string, unknown> = {
          updatedAt: now,
        };

        if (theme !== undefined) updateData.theme = theme;
        if (soundEnabled !== undefined) updateData.soundEnabled = soundEnabled;
        if (notificationsEnabled !== undefined) updateData.notificationsEnabled = notificationsEnabled;
        if (autoSaveEnabled !== undefined) updateData.autoSaveEnabled = autoSaveEnabled;
        if (difficultyLevel !== undefined) updateData.difficultyLevel = difficultyLevel;
        if (gameSpeed !== undefined) updateData.gameSpeed = gameSpeed;

        await db
          .update(userSettings)
          .set(updateData)
          .where(eq(userSettings.userId, userId));
      }

      // Fetch updated settings
      const updatedSettings = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      res.json({
        success: true,
        data: {
          message: 'Settings updated successfully',
          settings: {
            userId: updatedSettings[0].userId,
            theme: updatedSettings[0].theme,
            soundEnabled: updatedSettings[0].soundEnabled,
            notificationsEnabled: updatedSettings[0].notificationsEnabled,
            autoSaveEnabled: updatedSettings[0].autoSaveEnabled,
            difficultyLevel: updatedSettings[0].difficultyLevel,
            gameSpeed: updatedSettings[0].gameSpeed,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default UserProfileController;
