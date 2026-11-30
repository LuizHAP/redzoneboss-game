import { sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, text, unique } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { games } from './games';
import { players } from './players';
import { seasons } from './seasons';
import { teams } from './teams';

export const injuryNames = [
  'ankle',
  'hamstring',
  'concussion',
  'shoulder',
  'knee',
  'torn ACL',
] as const;
export const injuryStatuses = ['open', 'healed'] as const;

// One row per injury, written once when its game is final. Scoped to the career: the same player
// can be hurt in one career and healthy in another.
export const injuries = pgTable(
  'injuries',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id),
    playerId: text('player_id')
      .notNull()
      .references(() => players.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    week: integer('week').notNull(),
    name: text('name', { enum: injuryNames }).notNull(),
    seasonEnding: boolean('season_ending').notNull().default(false),
    weeksOut: integer('weeks_out').notNull(),
    weeksLeft: integer('weeks_left').notNull(),
    countedWeek: integer('counted_week').notNull(),
    status: text('status', { enum: injuryStatuses }).notNull().default('open'),
    starter: boolean('starter').notNull(),
    irWeek: integer('ir_week'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => [
    unique('injuries_game_player_key').on(table.gameId, table.playerId),
    enumCheck('injuries_name_check', table.name, injuryNames),
    enumCheck('injuries_status_check', table.status, injuryStatuses),
    index('injuries_career_open_team_idx').on(table.careerId, table.status, table.teamId),
    index('injuries_career_player_idx').on(table.careerId, table.playerId),
    index('injuries_season_week_idx').on(table.seasonId, table.week),
  ]
).enableRLS();

export type InjuryRow = typeof injuries.$inferSelect;
export type NewInjuryRow = typeof injuries.$inferInsert;
