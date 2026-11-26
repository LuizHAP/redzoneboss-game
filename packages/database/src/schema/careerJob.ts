import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { games } from './games';
import { seasons } from './seasons';
import { teams } from './teams';

export const jobGoals = ['contend', 'playoffs', 'above_500', 'rebuild'] as const;
export const dismissalReasons = ['losing_streak', 'black_monday'] as const;

// The three trusts after each game of the career's team. A career with no rows is at its
// starting values, so the table needs no backfill.
export const careerJobStandings = pgTable(
  'career_job_standings',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id),
    week: integer('week').notNull(),
    owner: integer('owner').notNull(),
    fans: integer('fans').notNull(),
    lockerRoom: integer('locker_room').notNull(),
    ownerDelta: integer('owner_delta').notNull(),
    fansDelta: integer('fans_delta').notNull(),
    lockerRoomDelta: integer('locker_room_delta').notNull(),
    jobScore: integer('job_score').notNull(),
    factors: jsonb('factors')
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => [
    uniqueIndex('career_job_standings_game_unique').on(table.careerId, table.gameId),
    index('career_job_standings_game_id_idx').on(table.gameId),
    index('career_job_standings_week_idx').on(table.careerId, table.week),
    check(
      'career_job_standings_range_check',
      sql`${table.owner} between 0 and 100 and ${table.fans} between 0 and 100 and ${table.lockerRoom} between 0 and 100`
    ),
  ]
).enableRLS();

export const careerSeasonGoals = pgTable(
  'career_season_goals',
  {
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    goal: text('goal', { enum: jobGoals }).notNull(),
    strengthRank: integer('strength_rank').notNull(),
    expectedWinRate: numeric('expected_win_rate', { precision: 4, scale: 3 }).notNull(),
    // What the three trusts were when the stint with this team began
    startTrust: integer('start_trust').notNull().default(60),
  },
  (table) => [
    primaryKey({ columns: [table.careerId, table.seasonId, table.teamId] }),
    enumCheck('career_season_goals_goal_check', table.goal, jobGoals),
  ]
).enableRLS();

export const careerDismissals = pgTable(
  'career_dismissals',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    week: integer('week').notNull(),
    reason: text('reason', { enum: dismissalReasons }).notNull(),
    owner: integer('owner').notNull(),
    fans: integer('fans').notNull(),
    lockerRoom: integer('locker_room').notNull(),
    jobScore: integer('job_score').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    resolvedAt: text('resolved_at'),
  },
  (table) => [
    enumCheck('career_dismissals_reason_check', table.reason, dismissalReasons),
    uniqueIndex('career_dismissals_one_open_per_career')
      .on(table.careerId)
      .where(sql`${table.resolvedAt} is null`),
  ]
).enableRLS();

export const careerJobOffers = pgTable(
  'career_job_offers',
  {
    id: text('id').primaryKey(),
    dismissalId: text('dismissal_id')
      .notNull()
      .references(() => careerDismissals.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    position: integer('position').notNull(),
    strengthRank: integer('strength_rank').notNull(),
    wins: integer('wins').notNull(),
    losses: integer('losses').notNull(),
    ties: integer('ties').notNull(),
    goal: text('goal', { enum: jobGoals }).notNull(),
    acceptedAt: text('accepted_at'),
  },
  (table) => [
    uniqueIndex('career_job_offers_team_unique').on(table.dismissalId, table.teamId),
    enumCheck('career_job_offers_goal_check', table.goal, jobGoals),
  ]
).enableRLS();

export type CareerJobStanding = typeof careerJobStandings.$inferSelect;
export type CareerSeasonGoal = typeof careerSeasonGoals.$inferSelect;
export type CareerDismissal = typeof careerDismissals.$inferSelect;
export type CareerJobOffer = typeof careerJobOffers.$inferSelect;
