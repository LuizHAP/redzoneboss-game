import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

import { teams } from './teams';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').unique(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  favoriteTeamId: text('favorite_team_id').references(() => teams.id),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
  lastLoginAt: text('last_login_at'),
});

export const userSettings = sqliteTable('user_settings', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id)
    .unique(),
  theme: text('theme', { enum: ['light', 'dark', 'system'] })
    .notNull()
    .default('system'),
  soundEnabled: integer('sound_enabled', { mode: 'boolean' }).notNull().default(true),
  notificationsEnabled: integer('notifications_enabled', { mode: 'boolean' })
    .notNull()
    .default(true),
  autoSaveEnabled: integer('auto_save_enabled', { mode: 'boolean' }).notNull().default(true),
  difficultyLevel: text('difficulty_level', { enum: ['rookie', 'pro', 'all_pro', 'all_madden'] })
    .notNull()
    .default('pro'),
  gameSpeed: text('game_speed', { enum: ['slow', 'normal', 'fast'] })
    .notNull()
    .default('normal'),
  hasCompletedTutorial: integer('has_completed_tutorial', { mode: 'boolean' })
    .notNull()
    .default(false),
  tutorialProgress: text('tutorial_progress'), // JSON string for tracking which steps completed
  lastTutorialStep: text('last_tutorial_step'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const savedGames = sqliteTable('saved_games', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  name: text('name').notNull(),
  description: text('description'),
  gameState: text('game_state').notNull(), // JSON string of game state
  seasonId: text('season_id'),
  currentWeek: integer('current_week'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserSettings = typeof userSettings.$inferSelect;
export type NewUserSettings = typeof userSettings.$inferInsert;
export type SavedGame = typeof savedGames.$inferSelect;
export type NewSavedGame = typeof savedGames.$inferInsert;
