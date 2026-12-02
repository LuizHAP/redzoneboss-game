import { sql } from 'drizzle-orm';
import { check, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { leagues } from './leagues';
import { teams } from './teams';
import { users } from './users';

export const careerStatuses = ['active', 'ended'] as const;

export const careers = pgTable(
  'careers',
  {
    id: text('id').primaryKey(),
    // Null for a friends league's shared world, which belongs to the league instead.
    userId: uuid('user_id').references(() => users.id),
    leagueId: uuid('league_id').references(() => leagues.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    status: text('status', { enum: careerStatuses }).notNull().default('active'),
    startedAt: timestamp('started_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true, mode: 'string' }),
    // Set while an admin fast-forwards the career; its shape is the league's FastForwardMark.
    fastForward: jsonb('fast_forward'),
  },
  (table) => ({
    statusCheck: enumCheck('careers_status_check', table.status, careerStatuses),
    oneActivePerUser: uniqueIndex('careers_one_active_per_user')
      .on(table.userId)
      .where(sql`${table.status} = 'active'`),
    worldOwnerCheck: check(
      'careers_world_owner_check',
      sql`(${table.userId} IS NOT NULL AND ${table.leagueId} IS NULL) OR (${table.userId} IS NULL AND ${table.leagueId} IS NOT NULL)`
    ),
    leagueIdUnique: uniqueIndex('careers_league_id_unique')
      .on(table.leagueId)
      .where(sql`${table.leagueId} IS NOT NULL`),
  })
).enableRLS();

export type Career = typeof careers.$inferSelect;
export type NewCareer = typeof careers.$inferInsert;
