import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { jobGoals } from './careerJob';
import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { seasons } from './seasons';
import { teams } from './teams';

export const employedOfferStatuses = ['waiting', 'taken', 'declined', 'expired'] as const;

export const careerEmployedOffers = pgTable(
  'career_employed_offers',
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
    strengthRank: integer('strength_rank').notNull(),
    ownStrengthRank: integer('own_strength_rank').notNull(),
    wins: integer('wins').notNull(),
    losses: integer('losses').notNull(),
    ties: integer('ties').notNull(),
    goal: text('goal', { enum: jobGoals }).notNull(),
    jobScore: integer('job_score').notNull(),
    status: text('status', { enum: employedOfferStatuses }).notNull().default('waiting'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    answeredAt: text('answered_at'),
    movedAt: text('moved_at'),
  },
  (table) => [
    enumCheck('career_employed_offers_goal_check', table.goal, jobGoals),
    enumCheck('career_employed_offers_status_check', table.status, employedOfferStatuses),
    uniqueIndex('career_employed_offers_career_season_unique').on(table.careerId, table.seasonId),
    index('career_employed_offers_season_id_idx').on(table.seasonId),
    index('career_employed_offers_team_id_idx').on(table.teamId),
  ]
).enableRLS();

export type CareerEmployedOffer = typeof careerEmployedOffers.$inferSelect;
