import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

import { seasons } from './seasons';
import { teams } from './teams';

/**
 * Game Settings Table
 *
 * Stores application-wide game settings including the selected franchise.
 * This table uses a singleton pattern with a fixed ID to ensure only one
 * settings record exists for the application instance.
 *
 * Unlike user_settings which requires authentication, this table stores
 * settings that persist for the local application (e.g., Electron app).
 */
export const gameSettings = sqliteTable('game_settings', {
  // Use a fixed ID 'default' for singleton pattern
  id: text('id').primaryKey().default('default'),

  // Selected franchise (team) for the current game session
  selectedFranchiseId: text('selected_franchise_id').references(() => teams.id),

  // Cache of franchise data for quick access (JSON string)
  // This allows loading franchise info without joining to teams table
  selectedFranchiseData: text('selected_franchise_data'),

  // Current active season
  currentSeasonId: text('current_season_id').references(() => seasons.id),

  // Flag to track if localStorage data has been migrated
  localStorageMigrated: integer('local_storage_migrated', { mode: 'boolean' })
    .notNull()
    .default(false),

  // Timestamps
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export type GameSettings = typeof gameSettings.$inferSelect;
export type NewGameSettings = typeof gameSettings.$inferInsert;
