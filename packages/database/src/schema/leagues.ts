import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  boolean,
} from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { groups } from './groups';
import { teams } from './teams';
import { users } from './users';

export const leagueStatuses = ['lobby', 'running', 'complete'] as const;
export const closeVias = ['all_ready', 'deadline', 'owner'] as const;

export const leagues = pgTable(
  'leagues',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    status: text('status', { enum: leagueStatuses }).notNull().default('lobby'),
    deadlineMinutes: smallint('deadline_minutes').notNull().default(1260),
    timeZone: text('time_zone').notNull(),
    weekOpenedAt: timestamp('week_opened_at', { withTimezone: true, mode: 'string' }),
    deadlineAt: timestamp('deadline_at', { withTimezone: true, mode: 'string' }),
    startedAt: timestamp('started_at', { withTimezone: true, mode: 'string' }),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    enumCheck('leagues_status_check', table.status, leagueStatuses),
    check('leagues_deadline_check', sql`${table.deadlineMinutes} BETWEEN 0 AND 1439`),
    check('leagues_time_zone_check', sql`char_length(${table.timeZone}) BETWEEN 1 AND 64`),
    uniqueIndex('leagues_group_id_unique').on(table.groupId),
    index('leagues_due_idx')
      .on(table.deadlineAt)
      .where(sql`${table.status} = 'running'`),
  ]
).enableRLS();

export const leagueSeats = pgTable(
  'league_seats',
  {
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    takenAt: timestamp('taken_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    playing: boolean('playing').notNull().default(true),
    readyWeek: integer('ready_week'),
    readyAt: timestamp('ready_at', { withTimezone: true, mode: 'string' }),
  },
  (table) => [
    primaryKey({ columns: [table.leagueId, table.userId] }),
    uniqueIndex('league_seats_club_unique').on(table.leagueId, table.teamId),
    uniqueIndex('league_seats_one_per_account').on(table.userId),
  ]
).enableRLS();

export const leagueWeekCloses = pgTable(
  'league_week_closes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    week: integer('week').notNull(),
    via: text('via', { enum: closeVias }).notNull(),
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
    closedAt: timestamp('closed_at', { withTimezone: true, mode: 'string' }),
    humans: smallint('humans'),
    humansReady: smallint('humans_ready'),
    aiTeamIds: text('ai_team_ids')
      .array()
      .notNull()
      .default(sql`'{}'`),
  },
  (table) => [
    enumCheck('league_week_closes_via_check', table.via, closeVias),
    uniqueIndex('league_week_closes_week_unique').on(table.leagueId, table.week),
  ]
).enableRLS();

export type League = typeof leagues.$inferSelect;
export type LeagueSeat = typeof leagueSeats.$inferSelect;
export type LeagueWeekClose = typeof leagueWeekCloses.$inferSelect;
