import { sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { games } from './games';
import { seasons } from './seasons';
import { teams } from './teams';
import { users } from './users';

// What one game of a career's team earned in the coach ranking. A row is final once written.
export const careerGamePoints = pgTable(
  'career_game_points',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id),
    seasonWeek: integer('season_week').notNull(),
    playoff: boolean('playoff').notNull(),
    base: integer('base').notNull(),
    bonus: integer('bonus').notNull(),
    multiplier: integer('multiplier').notNull(),
    ratingGap: integer('rating_gap').notNull(),
    points: integer('points').notNull(),
    // ISO UTC: the calendar week of the boards is read from it
    recordedAt: text('recorded_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => [
    uniqueIndex('career_game_points_game_unique').on(table.careerId, table.gameId),
    index('career_game_points_game_id_idx').on(table.gameId),
    index('career_game_points_recorded_idx').on(table.recordedAt),
    index('career_game_points_user_idx').on(table.userId),
  ]
).enableRLS();

export type CareerGamePoints = typeof careerGamePoints.$inferSelect;
