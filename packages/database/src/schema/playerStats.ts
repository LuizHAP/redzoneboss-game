import { sql } from 'drizzle-orm';
import { pgTable, text, integer, primaryKey, index } from 'drizzle-orm/pg-core';

import { players } from './players';
import { seasons } from './seasons';

export const playerStats = pgTable(
  'player_stats',
  {
    playerId: text('player_id')
      .notNull()
      .references(() => players.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    gamesPlayed: integer('games_played').notNull().default(0),
    // Passing stats
    passingYards: integer('passing_yards').default(0),
    passingTouchdowns: integer('passing_touchdowns').default(0),
    interceptions: integer('interceptions').default(0),
    completions: integer('completions').default(0),
    attempts: integer('attempts').default(0),
    // Rushing stats
    rushingYards: integer('rushing_yards').default(0),
    rushingTouchdowns: integer('rushing_touchdowns').default(0),
    carries: integer('carries').default(0),
    // Receiving stats
    receivingYards: integer('receiving_yards').default(0),
    receivingTouchdowns: integer('receiving_touchdowns').default(0),
    receptions: integer('receptions').default(0),
    targets: integer('targets').default(0),
    // Defense stats
    tackles: integer('tackles').default(0),
    sacks: integer('sacks').default(0),
    forcedFumbles: integer('forced_fumbles').default(0),
    defensiveInterceptions: integer('defensive_interceptions').default(0),
    // Kicking stats
    fieldGoalsMade: integer('field_goals_made').default(0),
    fieldGoalsAttempted: integer('field_goals_attempted').default(0),
    extraPointsMade: integer('extra_points_made').default(0),
    extraPointsAttempted: integer('extra_points_attempted').default(0),
    // Punting, in net yards
    punts: integer('punts').default(0),
    puntYards: integer('punt_yards').default(0),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.playerId, table.seasonId] }),
    seasonIndex: index('player_stats_season_id_idx').on(table.seasonId),
  })
).enableRLS();

export type PlayerStats = typeof playerStats.$inferSelect;
export type NewPlayerStats = typeof playerStats.$inferInsert;
