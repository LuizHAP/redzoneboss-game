/**
 * User Sync Service
 *
 * Handles synchronization between Supabase auth users and local SQLite database.
 * User data is stored in Supabase as the source of truth, but a local reference
 * is maintained in SQLite for game-related queries and relationships.
 */

import crypto from 'crypto';

import { eq } from 'drizzle-orm';

import { getDatabase, initDatabase } from '@/db/connection';
import { users, userSettings } from '@/db/schema/schema';
import { isSupabaseConfigured, getSupabaseAdminClient } from '@/lib/supabase';

export interface SupabaseUserData {
  id: string;
  email?: string | null;
  user_metadata?: {
    username?: string;
    display_name?: string;
    avatar_url?: string;
  };
}

export interface LocalUserData {
  id: string;
  username: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  favoriteTeamId: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface UserSyncResult {
  success: boolean;
  user: LocalUserData | null;
  created: boolean;
  error?: string;
}

/**
 * Generate a unique ID using crypto
 */
function generateId(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Generate a default username from email or random string
 */
function generateUsername(email?: string | null, existingUsername?: string): string {
  if (existingUsername) return existingUsername;
  if (email) {
    const localPart = email.split('@')[0];
    if (localPart === undefined) return `user_${generateId().substring(0, 8)}`;
    // Clean the local part to only allow alphanumeric and underscores
    return localPart.replace(/[^a-zA-Z0-9_]/g, '_').substring(0, 30);
  }
  return `user_${generateId().substring(0, 8)}`;
}

/**
 * Find or create a local user record for a Supabase auth user
 */
export async function syncUserFromSupabase(supabaseUserId: string): Promise<UserSyncResult> {
  try {
    initDatabase();
    const db = getDatabase();

    if (!db) {
      return {
        success: false,
        user: null,
        created: false,
        error: 'Database not initialized',
      };
    }

    // First, check if user already exists locally with the Supabase ID
    const existingUser = await db.select().from(users).where(eq(users.id, supabaseUserId)).limit(1);

    if (existingUser.length > 0) {
      // User exists, update lastLoginAt
      const now = new Date().toISOString();
      await db
        .update(users)
        .set({ lastLoginAt: now, updatedAt: now })
        .where(eq(users.id, supabaseUserId));

      const updatedUser = await db
        .select()
        .from(users)
        .where(eq(users.id, supabaseUserId))
        .limit(1);

      return {
        success: true,
        user: updatedUser[0] as LocalUserData,
        created: false,
      };
    }

    // User doesn't exist locally, try to get data from Supabase
    let supabaseUserData: SupabaseUserData | null = null;

    if (isSupabaseConfigured()) {
      try {
        const adminClient = getSupabaseAdminClient();
        const { data, error } = await adminClient.auth.admin.getUserById(supabaseUserId);

        if (!error && data?.user) {
          supabaseUserData = {
            id: data.user.id,
            email: data.user.email ?? null,
            user_metadata: data.user.user_metadata,
          };
        }
      } catch (supabaseError) {
        // Supabase admin not available or error - will create with minimal data
        console.warn('[UserSync] Could not fetch Supabase user data:', supabaseError);
      }
    }

    // Create the local user record
    const now = new Date().toISOString();
    const email = supabaseUserData?.email ?? null;
    const metadata = supabaseUserData?.user_metadata;

    // Generate a unique username
    let username = generateUsername(email, metadata?.username);

    // Check if username already exists and make it unique if needed
    const usernameExists = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (usernameExists.length > 0) {
      username = `${username}_${generateId().substring(0, 6)}`;
    }

    await db.insert(users).values({
      id: supabaseUserId,
      username,
      email,
      displayName: metadata?.display_name ?? null,
      avatarUrl: metadata?.avatar_url ?? null,
      favoriteTeamId: null,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    });

    const newUser = await db.select().from(users).where(eq(users.id, supabaseUserId)).limit(1);

    return {
      success: true,
      user: newUser[0] as LocalUserData,
      created: true,
    };
  } catch (error) {
    console.error('[UserSync] Error syncing user:', error);
    return {
      success: false,
      user: null,
      created: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Ensure a user exists locally, creating if necessary
 * This is used for profile endpoints to handle missing users gracefully
 */
export async function ensureLocalUser(
  userId: string,
  options?: {
    username?: string;
    email?: string;
    displayName?: string;
  }
): Promise<UserSyncResult> {
  try {
    initDatabase();
    const db = getDatabase();

    if (!db) {
      return {
        success: false,
        user: null,
        created: false,
        error: 'Database not initialized',
      };
    }

    // Check if user exists
    const existingUser = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (existingUser.length > 0) {
      return {
        success: true,
        user: existingUser[0] as LocalUserData,
        created: false,
      };
    }

    // Try to sync from Supabase if it looks like a UUID
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);

    if (isUUID) {
      return await syncUserFromSupabase(userId);
    }

    // Create a local user with provided options
    const now = new Date().toISOString();
    let username = options?.username || generateUsername(options?.email);

    // Check if username already exists and make it unique if needed
    const usernameExists = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (usernameExists.length > 0) {
      username = `${username}_${generateId().substring(0, 6)}`;
    }

    await db.insert(users).values({
      id: userId,
      username,
      email: options?.email ?? null,
      displayName: options?.displayName ?? null,
      avatarUrl: null,
      favoriteTeamId: null,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    });

    const newUser = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    return {
      success: true,
      user: newUser[0] as LocalUserData,
      created: true,
    };
  } catch (error) {
    console.error('[UserSync] Error ensuring local user:', error);
    return {
      success: false,
      user: null,
      created: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Create default user settings if they don't exist
 */
export async function ensureUserSettings(userId: string): Promise<boolean> {
  try {
    initDatabase();
    const db = getDatabase();

    if (!db) {
      return false;
    }

    // Check if settings exist
    const existingSettings = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    if (existingSettings.length > 0) {
      return true;
    }

    // Create default settings
    const now = new Date().toISOString();
    const settingsId = `settings-${generateId()}`;

    await db.insert(userSettings).values({
      id: settingsId,
      userId,
      theme: 'system',
      soundEnabled: true,
      notificationsEnabled: true,
      autoSaveEnabled: true,
      difficultyLevel: 'pro',
      gameSpeed: 'normal',
      createdAt: now,
      updatedAt: now,
    });

    return true;
  } catch (error) {
    console.error('[UserSync] Error ensuring user settings:', error);
    return false;
  }
}

/**
 * Check if a username is available
 */
export async function isUsernameAvailable(
  username: string,
  excludeUserId?: string
): Promise<boolean> {
  try {
    initDatabase();
    const db = getDatabase();

    if (!db) {
      return false;
    }

    const existingUser = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (existingUser.length === 0) {
      return true;
    }

    // If excludeUserId is provided, check if the existing user is the same
    const existingRow = existingUser[0];
    if (excludeUserId && existingRow !== undefined && existingRow.id === excludeUserId) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('[UserSync] Error checking username availability:', error);
    return false;
  }
}

export default {
  syncUserFromSupabase,
  ensureLocalUser,
  ensureUserSettings,
  isUsernameAvailable,
};
