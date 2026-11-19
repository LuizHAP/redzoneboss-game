import { integer, pgTable, text, timestamp, unique } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { seasons } from './seasons';

export const draftStatuses = ['open', 'complete'] as const;

export const drafts = pgTable(
  'drafts',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    status: text('status', { enum: draftStatuses }).notNull().default('open'),
    // The overall number on the clock; one past the last slot when the draft is done.
    currentPick: integer('current_pick').notNull().default(1),
    totalPicks: integer('total_picks').notNull(),
    trimmedAt: timestamp('trimmed_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    enumCheck('drafts_status_check', table.status, draftStatuses),
    unique('drafts_career_season_unique').on(table.careerId, table.seasonId),
  ]
).enableRLS();

export type Draft = typeof drafts.$inferSelect;
export type NewDraft = typeof drafts.$inferInsert;
