import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { users } from './users';

export const ideaModerations = ['pending', 'approved', 'declined'] as const;
export const ideaStatuses = ['voting', 'planned', 'in_progress', 'done'] as const;

// Read and written only through the server's own connection: with RLS on and no policy, the data
// API shows nobody a row, the author's own included.
export const ideas = pgTable(
  'ideas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    title: text('title').notNull(),
    description: text('description').notNull(),
    showUsername: boolean('show_username').notNull().default(false),
    moderation: text('moderation', { enum: ideaModerations }).notNull().default('pending'),
    status: text('status', { enum: ideaStatuses }).notNull().default('voting'),
    declineReason: text('decline_reason'),
    reviewedBy: uuid('reviewed_by').references(() => users.id),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'ideas_title_check',
      sql`${table.title} = btrim(${table.title}) AND char_length(${table.title}) BETWEEN 3 AND 80`
    ),
    check(
      'ideas_description_check',
      sql`${table.description} = btrim(${table.description}) AND char_length(${table.description}) BETWEEN 10 AND 500`
    ),
    enumCheck('ideas_moderation_check', table.moderation, ideaModerations),
    enumCheck('ideas_status_check', table.status, ideaStatuses),
    check(
      'ideas_decline_reason_check',
      sql`(${table.moderation} = 'declined') = (${table.declineReason} IS NOT NULL) AND (${table.declineReason} IS NULL OR char_length(${table.declineReason}) BETWEEN 1 AND 200)`
    ),
    check(
      'ideas_review_check',
      sql`(${table.moderation} = 'pending') = (${table.reviewedBy} IS NULL AND ${table.reviewedAt} IS NULL)`
    ),
    index('ideas_moderation_created_idx').on(table.moderation, table.createdAt, table.id),
    index('ideas_user_created_idx').on(table.userId, table.createdAt),
  ]
).enableRLS();

// The primary key is the one-vote-per-account rule, and its index (idea first) serves the count.
export const ideaVotes = pgTable(
  'idea_votes',
  {
    ideaId: uuid('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.ideaId, table.userId] }),
    index('idea_votes_user_id_idx').on(table.userId),
  ]
).enableRLS();

export type Idea = typeof ideas.$inferSelect;
