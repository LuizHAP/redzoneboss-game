import { sql } from 'drizzle-orm';
import {
  pgTable,
  text,
  integer,
  boolean,
  uuid,
  timestamp,
  varchar,
  date,
} from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { teams } from './teams';

export const GUIDED_GAME_STATES = ['due', 'replay', 'done'] as const;
export type GuidedGameState = (typeof GUIDED_GAME_STATES)[number];

// The real project already had this table (spec FR-014), so its shape is the one kept here:
// uuid ids, timestamptz dates and its own profile columns.
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey(),
    email: text('email').notNull().unique(),
    username: text('username').notNull().unique(),
    avatarUrl: text('avatar_url'),
    favoriteTeamId: text('favorite_team_id').references(() => teams.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
    phoneNumber: varchar('phone_number'),
    profilePictureUrl: varchar('profile_picture_url'),
    dateOfBirth: date('date_of_birth', { mode: 'string' }),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true, mode: 'string' }),
    displayName: text('display_name'),
    // False only for an account a sign-in provider created, until its owner picks a username.
    usernameChosen: boolean('username_chosen').notNull().default(true),
    // When the analytics counted the account's creation; null until the game first sees it.
    signupCountedAt: timestamp('signup_counted_at', { withTimezone: true, mode: 'string' }),
    signupUtmSource: text('signup_utm_source'),
    signupUtmMedium: text('signup_utm_medium'),
    signupUtmCampaign: text('signup_utm_campaign'),
    signupReferrerDomain: text('signup_referrer_domain'),
    // Off when the player left the public coach ranking; the points are kept.
    showInRanking: boolean('show_in_ranking').notNull().default(true),
    guidedGame: text('guided_game', { enum: GUIDED_GAME_STATES }).notNull().default('due'),
  },
  (table) => ({
    guidedGameCheck: enumCheck('users_guided_game_check', table.guidedGame, GUIDED_GAME_STATES),
  })
).enableRLS();

const themes = ['light', 'dark', 'system'] as const;
const difficultyLevels = ['rookie', 'pro', 'all_pro', 'all_madden'] as const;
const gameSpeeds = ['slow', 'normal', 'fast'] as const;

export const userSettings = pgTable(
  'user_settings',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id)
      .unique(),
    theme: text('theme', { enum: themes }).notNull().default('system'),
    soundEnabled: boolean('sound_enabled').notNull().default(true),
    notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
    autoSaveEnabled: boolean('auto_save_enabled').notNull().default(true),
    difficultyLevel: text('difficulty_level', { enum: difficultyLevels }).notNull().default('pro'),
    gameSpeed: text('game_speed', { enum: gameSpeeds }).notNull().default('normal'),
    hasCompletedTutorial: boolean('has_completed_tutorial').notNull().default(false),
    tutorialProgress: text('tutorial_progress'), // JSON string for tracking which steps completed
    lastTutorialStep: text('last_tutorial_step'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    themeCheck: enumCheck('user_settings_theme_check', table.theme, themes),
    difficultyLevelCheck: enumCheck(
      'user_settings_difficulty_level_check',
      table.difficultyLevel,
      difficultyLevels
    ),
    gameSpeedCheck: enumCheck('user_settings_game_speed_check', table.gameSpeed, gameSpeeds),
  })
).enableRLS();

export const savedGames = pgTable('saved_games', {
  id: text('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  name: text('name').notNull(),
  description: text('description'),
  gameState: text('game_state').notNull(), // JSON string of game state
  seasonId: text('season_id'),
  currentWeek: integer('current_week'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`now()::text`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`now()::text`),
}).enableRLS();

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserSettings = typeof userSettings.$inferSelect;
export type NewUserSettings = typeof userSettings.$inferInsert;
export type SavedGame = typeof savedGames.$inferSelect;
export type NewSavedGame = typeof savedGames.$inferInsert;
