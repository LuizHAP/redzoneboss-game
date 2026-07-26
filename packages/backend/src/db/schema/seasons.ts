import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';

import { teams } from './teams';

export const seasons = sqliteTable('seasons', {
  id: text('id').primaryKey(),
  year: integer('year').notNull().unique(),
  name: text('name').notNull(), // e.g., "2024 NFL Season"
  status: text('status', { enum: ['upcoming', 'preseason', 'regular', 'playoffs', 'completed'] })
    .notNull()
    .default('upcoming'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  currentWeek: integer('current_week').default(0),
  totalWeeks: integer('total_weeks').notNull().default(18),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const teamStats = sqliteTable(
  'team_stats',
  {
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    wins: integer('wins').notNull().default(0),
    losses: integer('losses').notNull().default(0),
    ties: integer('ties').notNull().default(0),
    pointsFor: integer('points_for').notNull().default(0),
    pointsAgainst: integer('points_against').notNull().default(0),
    divisionRank: integer('division_rank'),
    conferenceRank: integer('conference_rank'),
    createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
    updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.teamId, table.seasonId] }),
  })
);

export type Season = typeof seasons.$inferSelect;
export type NewSeason = typeof seasons.$inferInsert;
export type TeamStats = typeof teamStats.$inferSelect;
export type NewTeamStats = typeof teamStats.$inferInsert;
