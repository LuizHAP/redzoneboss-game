import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

import { games } from './games';

// A game's whole situation lives here between requests, so any server process can make its next
// play.
export const liveGames = pgTable('live_games', {
  gameId: text('game_id')
    .primaryKey()
    .references(() => games.id, { onDelete: 'cascade' }),
  snap: integer('snap').notNull(),
  situation: jsonb('situation').notNull(),
  answer: jsonb('answer'),
  // Both teams' rosters from the opening kickoff, so a snap does not load them again.
  rosters: jsonb('rosters'),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`now()::text`),
}).enableRLS();

// The week's other games are played once, at the player's kickoff, and shown up to the live
// game's clock from here.
export const decidedPlays = pgTable(
  'decided_plays',
  {
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    ordinal: integer('ordinal').notNull(),
    elapsedStart: integer('elapsed_start').notNull(),
    row: jsonb('row').notNull(),
    homeScore: integer('home_score').notNull(),
    awayScore: integer('away_score').notNull(),
    quarter: integer('quarter').notNull(),
    timeRemaining: integer('time_remaining').notNull(),
    isFinal: boolean('is_final').notNull().default(false),
    highlight: jsonb('highlight'),
    lastScoringTeam: text('last_scoring_team', { enum: ['home', 'away'] }),
    revealed: boolean('revealed').notNull().default(false),
    injuries: jsonb('injuries'),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.gameId, table.ordinal] }),
    revealIndex: index('decided_plays_reveal_idx').on(
      table.gameId,
      table.revealed,
      table.elapsedStart
    ),
  })
).enableRLS();

export type LiveGameRow = typeof liveGames.$inferSelect;
export type DecidedPlay = typeof decidedPlays.$inferSelect;
export type NewDecidedPlay = typeof decidedPlays.$inferInsert;
