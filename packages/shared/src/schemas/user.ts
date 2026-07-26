import { z } from 'zod';

// Theme options
export const themes = ['light', 'dark', 'system'] as const;
export type Theme = (typeof themes)[number];

// Difficulty levels
export const difficultyLevels = ['rookie', 'pro', 'all_pro', 'all_madden'] as const;
export type DifficultyLevel = (typeof difficultyLevels)[number];

// Game speed options
export const gameSpeeds = ['slow', 'normal', 'fast'] as const;
export type GameSpeed = (typeof gameSpeeds)[number];

/**
 * User validation schema
 */
export const userSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be 30 characters or less')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Invalid email address').optional().nullable(),
  displayName: z
    .string()
    .min(1)
    .max(50, 'Display name must be 50 characters or less')
    .optional()
    .nullable(),
  avatarUrl: z.string().url('Avatar URL must be a valid URL').optional().nullable(),
  favoriteTeamId: z.string().min(1).optional().nullable(),
  lastLoginAt: z.string().datetime().optional().nullable(),
});

/**
 * User creation schema (without ID)
 */
export const createUserSchema = userSchema.omit({ id: true, lastLoginAt: true });

/**
 * User update schema (all fields optional)
 */
export const updateUserSchema = userSchema.partial().omit({ id: true });

/**
 * User settings validation schema
 */
export const userSettingsSchema = z.object({
  id: z.string().min(1, 'Settings ID is required'),
  userId: z.string().min(1, 'User ID is required'),
  theme: z.enum(themes, { errorMap: () => ({ message: 'Theme must be light, dark, or system' }) }),
  soundEnabled: z.boolean(),
  notificationsEnabled: z.boolean(),
  autoSaveEnabled: z.boolean(),
  difficultyLevel: z.enum(difficultyLevels, {
    errorMap: () => ({ message: 'Invalid difficulty level' }),
  }),
  gameSpeed: z.enum(gameSpeeds, {
    errorMap: () => ({ message: 'Game speed must be slow, normal, or fast' }),
  }),
});

/**
 * User settings creation schema (without ID)
 */
export const createUserSettingsSchema = userSettingsSchema.omit({ id: true });

/**
 * User settings update schema (all fields optional except userId)
 */
export const updateUserSettingsSchema = userSettingsSchema.partial().required({ userId: true });

/**
 * Saved game validation schema
 */
export const savedGameSchema = z.object({
  id: z.string().min(1, 'Saved game ID is required'),
  userId: z.string().min(1, 'User ID is required'),
  name: z
    .string()
    .min(1, 'Save name is required')
    .max(100, 'Save name must be 100 characters or less'),
  description: z
    .string()
    .max(500, 'Description must be 500 characters or less')
    .optional()
    .nullable(),
  gameState: z.string().min(1, 'Game state is required'), // JSON string
  seasonId: z.string().min(1).optional().nullable(),
  currentWeek: z.number().int().min(0).max(22).optional().nullable(),
});

/**
 * Saved game creation schema (without ID)
 */
export const createSavedGameSchema = savedGameSchema.omit({ id: true });

/**
 * Saved game update schema (all fields optional except ID and userId)
 */
export const updateSavedGameSchema = savedGameSchema.partial().required({ id: true, userId: true });

// Type exports inferred from schemas
export type UserInput = z.infer<typeof userSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserSettingsInput = z.infer<typeof userSettingsSchema>;
export type CreateUserSettingsInput = z.infer<typeof createUserSettingsSchema>;
export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
export type SavedGameInput = z.infer<typeof savedGameSchema>;
export type CreateSavedGameInput = z.infer<typeof createSavedGameSchema>;
export type UpdateSavedGameInput = z.infer<typeof updateSavedGameSchema>;
