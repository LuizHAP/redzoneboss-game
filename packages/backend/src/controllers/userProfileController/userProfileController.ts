import crypto from 'crypto';

import { users, userSettings, teams, stadiums } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';
import { isValidUsername, USERNAME_RULE } from '@/services/usernameRules/usernameRules';
import {
  ensureLocalUser,
  ensureUserSettings,
  isUsernameAvailable,
} from '@/services/userSyncService';

/**
 * Generate a unique ID using crypto
 */
function generateId(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Get user profile with settings
 * @route GET /api/users/:userId/profile
 */
// users keeps its dates as timestamptz, which Postgres prints as '2026-10-07 13:17:36+00'; the
// profile has always answered with ISO strings, which every browser parses.
function toIsoDate(value: string): string {
  return new Date(value).toISOString();
}

export async function getProfile(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }

  const syncResult = await ensureLocalUser(userId);

  if (!syncResult.success || !syncResult.user) {
    throw NotFoundError(
      `User with ID '${userId}' not found. ${syncResult.error || 'Please ensure the user is authenticated.'}`
    );
  }

  await ensureUserSettings(userId);

  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const userRow = user[0];
  if (!userRow) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  const settings = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  let favoriteTeam = null;
  if (userRow.favoriteTeamId) {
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
      .where(eq(teams.id, userRow.favoriteTeamId))
      .limit(1);

    const teamRow = team[0];
    if (teamRow) {
      favoriteTeam = teamRow;
    }
  }

  const settingsRow = settings[0];
  res.json({
    success: true,
    data: {
      user: {
        id: userRow.id,
        username: userRow.username,
        email: userRow.email,
        displayName: userRow.displayName,
        avatarUrl: userRow.avatarUrl,
        createdAt: toIsoDate(userRow.createdAt),
        updatedAt: toIsoDate(userRow.updatedAt),
        lastLoginAt: userRow.lastLoginAt === null ? null : toIsoDate(userRow.lastLoginAt),
      },
      favoriteTeam,
      settings: settingsRow
        ? {
            theme: settingsRow.theme,
            soundEnabled: settingsRow.soundEnabled,
            notificationsEnabled: settingsRow.notificationsEnabled,
            autoSaveEnabled: settingsRow.autoSaveEnabled,
            difficultyLevel: settingsRow.difficultyLevel,
            gameSpeed: settingsRow.gameSpeed,
          }
        : null,
    },
  });
}

/**
 * Update user profile
 * @route PUT /api/users/:userId/profile
 */
export async function updateProfile(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }
  const { username, email, displayName, avatarUrl } = req.body;

  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (existingUser.length === 0) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  if (username) {
    if (!isValidUsername(username)) {
      throw BadRequestError(USERNAME_RULE);
    }
    const available = await isUsernameAvailable(username, userId);
    if (!available) {
      throw BadRequestError(`Username '${username}' is already taken`);
    }
  }

  const updateData: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (username !== undefined) updateData.username = username;
  if (email !== undefined) updateData.email = email;
  if (displayName !== undefined) updateData.displayName = displayName;
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

  await db.update(users).set(updateData).where(eq(users.id, userId));

  const updatedUser = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const updatedRow = updatedUser[0];
  if (!updatedRow) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  res.json({
    success: true,
    data: {
      message: 'Profile updated successfully',
      user: {
        id: updatedRow.id,
        username: updatedRow.username,
        email: updatedRow.email,
        displayName: updatedRow.displayName,
        avatarUrl: updatedRow.avatarUrl,
        createdAt: toIsoDate(updatedRow.createdAt),
        updatedAt: toIsoDate(updatedRow.updatedAt),
      },
    },
  });
}

/**
 * Get user settings
 * @route GET /api/users/:userId/settings
 */
export async function getSettings(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }

  const user = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  const settings = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const settingsRow = settings[0];
  if (!settingsRow) {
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
      userId: settingsRow.userId,
      theme: settingsRow.theme,
      soundEnabled: settingsRow.soundEnabled,
      notificationsEnabled: settingsRow.notificationsEnabled,
      autoSaveEnabled: settingsRow.autoSaveEnabled,
      difficultyLevel: settingsRow.difficultyLevel,
      gameSpeed: settingsRow.gameSpeed,
    },
  });
}

/**
 * Update user settings (creates if doesn't exist)
 * @route PUT /api/users/:userId/settings
 */
export async function updateSettings(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }
  const { theme, soundEnabled, notificationsEnabled, autoSaveEnabled, difficultyLevel, gameSpeed } =
    req.body;

  const validThemes = ['light', 'dark', 'system'];
  const validDifficulties = ['rookie', 'pro', 'all_pro', 'all_madden'];
  const validSpeeds = ['slow', 'normal', 'fast'];

  if (theme && !validThemes.includes(theme)) {
    throw BadRequestError(`Invalid theme. Must be one of: ${validThemes.join(', ')}`);
  }

  if (difficultyLevel && !validDifficulties.includes(difficultyLevel)) {
    throw BadRequestError(
      `Invalid difficulty level. Must be one of: ${validDifficulties.join(', ')}`
    );
  }

  if (gameSpeed && !validSpeeds.includes(gameSpeed)) {
    throw BadRequestError(`Invalid game speed. Must be one of: ${validSpeeds.join(', ')}`);
  }

  const user = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  const existingSettings = await db
    .select({ id: userSettings.id })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const now = new Date().toISOString();

  if (existingSettings.length === 0) {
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
    const updateData: Record<string, unknown> = {
      updatedAt: now,
    };

    if (theme !== undefined) updateData.theme = theme;
    if (soundEnabled !== undefined) updateData.soundEnabled = soundEnabled;
    if (notificationsEnabled !== undefined) updateData.notificationsEnabled = notificationsEnabled;
    if (autoSaveEnabled !== undefined) updateData.autoSaveEnabled = autoSaveEnabled;
    if (difficultyLevel !== undefined) updateData.difficultyLevel = difficultyLevel;
    if (gameSpeed !== undefined) updateData.gameSpeed = gameSpeed;

    await db.update(userSettings).set(updateData).where(eq(userSettings.userId, userId));
  }

  const updatedSettings = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const updatedRow = updatedSettings[0];
  if (!updatedRow) {
    throw NotFoundError('Settings not found after update');
  }

  res.json({
    success: true,
    data: {
      message: 'Settings updated successfully',
      settings: {
        userId: updatedRow.userId,
        theme: updatedRow.theme,
        soundEnabled: updatedRow.soundEnabled,
        notificationsEnabled: updatedRow.notificationsEnabled,
        autoSaveEnabled: updatedRow.autoSaveEnabled,
        difficultyLevel: updatedRow.difficultyLevel,
        gameSpeed: updatedRow.gameSpeed,
      },
    },
  });
}
