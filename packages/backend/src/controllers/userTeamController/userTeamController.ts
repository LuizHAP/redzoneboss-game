import { users, teams, stadiums } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';
import { toUsername } from '@/services/usernameRules/usernameRules';
import { ensureLocalUser, isUsernameAvailable } from '@/services/userSyncService';

/**
 * Get a user's favorite team
 * @route GET /api/users/:userId/team
 */
export async function getUserTeam(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }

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

  const userRow = user[0];
  if (!userRow) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  if (!userRow.favoriteTeamId) {
    res.json({
      success: true,
      data: {
        user: {
          id: userRow.id,
          username: userRow.username,
          displayName: userRow.displayName,
        },
        favoriteTeam: null,
      },
    });
    return;
  }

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
    .where(eq(teams.id, userRow.favoriteTeamId))
    .limit(1);

  const teamRow = team[0];
  res.json({
    success: true,
    data: {
      user: {
        id: userRow.id,
        username: userRow.username,
        displayName: userRow.displayName,
      },
      favoriteTeam: teamRow ?? null,
    },
  });
}

/**
 * Set a user's favorite team (create association)
 * @route POST /api/users/:userId/team
 */
export async function setUserTeam(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }
  const { teamId } = req.body;

  if (!teamId) {
    throw BadRequestError('teamId is required in request body');
  }

  const user = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

  const team = await db
    .select({ id: teams.id, name: teams.name, city: teams.city })
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1);

  const teamRow = team[0];
  if (!teamRow) {
    throw NotFoundError(`Team with ID '${teamId}' not found`);
  }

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
        id: teamRow.id,
        name: teamRow.name,
        city: teamRow.city,
      },
    },
  });
}

/**
 * Update a user's favorite team
 * @route PUT /api/users/:userId/team
 */
export async function updateUserTeam(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }
  const { teamId } = req.body;

  if (!teamId) {
    throw BadRequestError('teamId is required in request body');
  }

  const user = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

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

  const teamRow = team[0];
  if (!teamRow) {
    throw NotFoundError(`Team with ID '${teamId}' not found`);
  }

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
      favoriteTeam: teamRow,
    },
  });
}

/**
 * Remove a user's favorite team
 * @route DELETE /api/users/:userId/team
 */
export async function removeUserTeam(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;
  if (!userId) {
    throw BadRequestError('User ID is required');
  }

  const user = await db
    .select({ id: users.id, favoriteTeamId: users.favoriteTeamId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userId}' not found`);
  }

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
}

/**
 * Create a new user or return existing user
 * @route POST /api/users
 *
 * This endpoint is designed to handle demo/test user creation gracefully.
 * If a user with the same username already exists, it returns the existing user
 * instead of throwing an error, preventing repeated 400 errors.
 */
export async function createUser(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const {
    username: requestedUsername,
    email,
    displayName,
    favoriteTeamId,
    id: providedId,
  } = req.body;

  if (!requestedUsername) {
    throw BadRequestError('username is required');
  }
  // users.id is the Supabase auth id and the table requires an email, so no user exists without both.
  const isSupabaseId =
    typeof providedId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(providedId);
  if (!isSupabaseId || !email) {
    throw BadRequestError('id must be the Supabase user id, and email is required');
  }
  // The profile page sends the raw name before the email's @, which the users table may reject.
  const username = toUsername(requestedUsername);

  // Check if username already exists
  const existingUser = await db.select().from(users).where(eq(users.username, username)).limit(1);

  const existingRow = existingUser[0];
  if (existingRow) {
    res.status(200).json({
      success: true,
      data: {
        message: 'User already exists',
        user: existingRow,
        existed: true,
      },
    });
    return;
  }

  if (providedId) {
    const existingById = await db.select().from(users).where(eq(users.id, providedId)).limit(1);
    const existingByIdRow = existingById[0];

    if (existingByIdRow) {
      if (existingByIdRow.username !== username) {
        const available = await isUsernameAvailable(username, providedId);
        if (available) {
          const now = new Date().toISOString();
          await db
            .update(users)
            .set({
              username,
              email: email || existingByIdRow.email,
              displayName: displayName || existingByIdRow.displayName,
              updatedAt: now,
            })
            .where(eq(users.id, providedId));
        }
      }

      const updatedUser = await db.select().from(users).where(eq(users.id, providedId)).limit(1);
      const updatedRow = updatedUser[0];
      if (updatedRow) {
        res.status(200).json({
          success: true,
          data: {
            message: 'User already exists',
            user: updatedRow,
            existed: true,
          },
        });
        return;
      }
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
  const userId = providedId;
  const now = new Date().toISOString();

  await db.insert(users).values({
    id: userId,
    username,
    email,
    displayName: displayName || null,
    favoriteTeamId: favoriteTeamId || null,
    createdAt: now,
    updatedAt: now,
  });

  const newUser = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const newUserRow = newUser[0];
  if (!newUserRow) {
    throw new Error('Failed to fetch created user');
  }

  res.status(201).json({
    success: true,
    data: {
      message: 'User created successfully',
      user: newUserRow,
      existed: false,
    },
  });
}

/**
 * Get user by ID
 * @route GET /api/users/:userId
 *
 * This endpoint automatically syncs with Supabase if the user doesn't exist locally.
 */
export async function getUserById(req: Request, res: Response): Promise<void> {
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

  res.json({
    success: true,
    data: syncResult.user,
    synced: syncResult.created,
  });
}
