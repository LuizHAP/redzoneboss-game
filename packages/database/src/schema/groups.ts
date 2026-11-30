import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { users } from './users';

const codeAlphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const groups = pgTable(
  'groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    code: text('code').notNull(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'groups_name_check',
      sql`${table.name} = btrim(${table.name}) AND char_length(${table.name}) BETWEEN 3 AND 30`
    ),
    check('groups_code_check', sql.raw(`code ~ '^[${codeAlphabet}]{8}$'`)),
    uniqueIndex('groups_code_unique').on(table.code),
    index('groups_owner_id_idx').on(table.ownerId),
  ]
).enableRLS();

export const groupMembers = pgTable(
  'group_members',
  {
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    joinedAt: timestamp('joined_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.userId] }),
    index('group_members_user_id_idx').on(table.userId),
  ]
).enableRLS();

// Holds no code and no group: a wrong code has none, and the table must not become a log of guesses.
export const groupJoinAttempts = pgTable(
  'group_join_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    attemptedAt: timestamp('attempted_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('group_join_attempts_user_attempted_idx').on(table.userId, table.attemptedAt),
    index('group_join_attempts_attempted_idx').on(table.attemptedAt),
  ]
).enableRLS();

export type Group = typeof groups.$inferSelect;
export type GroupMember = typeof groupMembers.$inferSelect;
