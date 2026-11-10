import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { seasons } from './seasons';
import { teams } from './teams';

export const pressKinds = [
  'first_game',
  'after_win',
  'after_loss',
  'blowout_win',
  'blowout_loss',
  'win_streak',
  'loss_streak',
] as const;
export const pressTones = ['confident', 'humble', 'demanding', 'evasive'] as const;
export const pressStatuses = ['pending', 'answered', 'expired'] as const;

// The press question of a game of the career's team. The text is built from the kind, the facts and
// the id, so the row holds no wording.
export const careerPressQuestions = pgTable(
  'career_press_questions',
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
    kind: text('kind', { enum: pressKinds }).notNull(),
    facts: jsonb('facts').notNull(),
    status: text('status', { enum: pressStatuses }).notNull().default('pending'),
    tone: text('tone', { enum: pressTones }),
    ownerDelta: integer('owner_delta'),
    fansDelta: integer('fans_delta'),
    lockerRoomDelta: integer('locker_room_delta'),
    repeats: integer('repeats'),
    // The effect was added to a standing of the job
    applied: boolean('applied').notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    answeredAt: text('answered_at'),
  },
  (table) => [
    enumCheck('career_press_questions_kind_check', table.kind, pressKinds),
    enumCheck('career_press_questions_status_check', table.status, pressStatuses),
    uniqueIndex('career_press_questions_one_pending')
      .on(table.careerId)
      .where(sql`${table.status} = 'pending'`),
    index('career_press_questions_career_idx').on(table.careerId, table.createdAt),
  ]
).enableRLS();

export type CareerPressQuestion = typeof careerPressQuestions.$inferSelect;
