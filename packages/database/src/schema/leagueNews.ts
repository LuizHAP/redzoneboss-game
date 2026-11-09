import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core';

import { seasons } from './seasons';

// What the league did, in words, written once when a week closes. The type is plain text so a new
// kind of news needs no migration.
export const leagueNews = pgTable(
  'league_news',
  {
    id: text('id').primaryKey(),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id, { onDelete: 'cascade' }),
    week: integer('week').notNull(),
    type: text('type').notNull(),
    importance: integer('importance').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    teamIds: jsonb('team_ids')
      .notNull()
      .default(sql`'[]'::jsonb`),
    playerIds: jsonb('player_ids')
      .notNull()
      .default(sql`'[]'::jsonb`),
    gameId: text('game_id'),
    // `<seasonId>:<week>:<type>:<subject>`: writing a week twice adds nothing
    dedupeKey: text('dedupe_key').notNull().unique(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => [
    check('league_news_importance_check', sql`${table.importance} between 1 and 3`),
    index('league_news_season_week_idx').on(table.seasonId, table.week, table.importance),
  ]
).enableRLS();

export type LeagueNewsRow = typeof leagueNews.$inferSelect;
export type NewLeagueNews = typeof leagueNews.$inferInsert;
