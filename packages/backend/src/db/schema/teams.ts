import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { stadiums } from './stadiums';

export const teams = sqliteTable('teams', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  abbreviation: text('abbreviation').notNull().unique(),
  conference: text('conference', { enum: ['AFC', 'NFC'] }).notNull(),
  division: text('division', { enum: ['North', 'South', 'East', 'West'] }).notNull(),
  logoUrl: text('logo_url'),
  primaryColor: text('primary_color').notNull(),
  secondaryColor: text('secondary_color').notNull(),
  stadiumId: text('stadium_id')
    .notNull()
    .references(() => stadiums.id),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export type Team = typeof teams.$inferSelect;
export type NewTeam = typeof teams.$inferInsert;
