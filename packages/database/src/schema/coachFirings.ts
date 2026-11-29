import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { jobGoals } from './careerJob';
import { enumCheck } from './enumCheck';
import { seasons } from './seasons';
import { teams } from './teams';

export const coachFiringReasons = ['job_score', 'owner'] as const;

export const coachFirings = pgTable(
  'coach_firings',
  {
    id: text('id').primaryKey(),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    week: integer('week').notNull(),
    reason: text('reason', { enum: coachFiringReasons }).notNull(),
    wins: integer('wins').notNull(),
    losses: integer('losses').notNull(),
    ties: integer('ties').notNull(),
    goal: text('goal', { enum: jobGoals }).notNull(),
    owner: integer('owner').notNull(),
    fans: integer('fans').notNull(),
    lockerRoom: integer('locker_room').notNull(),
    jobScore: integer('job_score').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => [
    enumCheck('coach_firings_reason_check', table.reason, coachFiringReasons),
    enumCheck('coach_firings_goal_check', table.goal, jobGoals),
    check(
      'coach_firings_trust_range_check',
      sql`${table.owner} between 0 and 100 and ${table.fans} between 0 and 100 and ${table.lockerRoom} between 0 and 100`
    ),
    uniqueIndex('coach_firings_season_team_unique').on(table.seasonId, table.teamId),
    index('coach_firings_team_id_idx').on(table.teamId),
  ]
).enableRLS();

export type CoachFiring = typeof coachFirings.$inferSelect;
