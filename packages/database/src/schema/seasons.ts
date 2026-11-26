import { sql } from 'drizzle-orm';
import {
  pgTable,
  text,
  index,
  integer,
  primaryKey,
  unique,
  uniqueIndex,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { teams } from './teams';

const seasonStatuses = ['upcoming', 'preseason', 'regular', 'playoffs', 'completed'] as const;

// The round a team lost in, or champion.
export const playoffFinishes = [
  'wild_card',
  'divisional',
  'conference',
  'super_bowl',
  'champion',
] as const;

export const seasons = pgTable(
  'seasons',
  {
    id: text('id').primaryKey(),
    year: integer('year').notNull(),
    // Null for the league's base season, which careers copy and the site never plays.
    careerId: text('career_id').references((): AnyPgColumn => careers.id),
    name: text('name').notNull(), // e.g., "2024 NFL Season"
    status: text('status', { enum: seasonStatuses }).notNull().default('upcoming'),
    startDate: text('start_date'),
    endDate: text('end_date'),
    currentWeek: integer('current_week').default(0),
    totalWeeks: integer('total_weeks').notNull().default(18),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    statusCheck: enumCheck('seasons_status_check', table.status, seasonStatuses),
    careerYearUnique: unique('seasons_career_id_year_unique').on(table.careerId, table.year),
    baseYearUnique: uniqueIndex('seasons_base_year_unique')
      .on(table.year)
      .where(sql`${table.careerId} is null`),
  })
).enableRLS();

export const teamStats = pgTable(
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
    playoffSeed: integer('playoff_seed'),
    playoffFinish: text('playoff_finish', { enum: playoffFinishes }),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.teamId, table.seasonId] }),
    seasonIndex: index('team_stats_season_id_idx').on(table.seasonId),
    playoffFinishCheck: enumCheck(
      'team_stats_playoff_finish_check',
      table.playoffFinish,
      playoffFinishes
    ),
  })
).enableRLS();

export type Season = typeof seasons.$inferSelect;
export type NewSeason = typeof seasons.$inferInsert;
export type TeamStats = typeof teamStats.$inferSelect;
export type NewTeamStats = typeof teamStats.$inferInsert;
