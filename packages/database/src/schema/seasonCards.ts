import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { playoffFinishes, seasons } from './seasons';
import { users } from './users';

export const seasonCardFinishes = [...playoffFinishes, 'missed'] as const;

export const seasonCards = pgTable(
  'season_cards',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    username: text('username').notNull(),
    year: integer('year').notNull(),
    wins: integer('wins').notNull(),
    losses: integer('losses').notNull(),
    ties: integer('ties').notNull(),
    pointsFor: integer('points_for').notNull(),
    pointsAgainst: integer('points_against').notNull(),
    finish: text('finish', { enum: seasonCardFinishes }).notNull(),
    city: text('city').notNull(),
    rankingPosition: integer('ranking_position'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    enumCheck('season_cards_finish_check', table.finish, seasonCardFinishes),
    uniqueIndex('season_cards_career_season_unique').on(table.careerId, table.seasonId),
    index('season_cards_user_id_idx').on(table.userId),
    index('season_cards_season_id_idx').on(table.seasonId),
  ]
).enableRLS();

// One content-free row per card created, so the daily limit survives a card's deletion.
export const seasonCardCreations = pgTable(
  'season_card_creations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('season_card_creations_user_created_idx').on(table.userId, table.createdAt)]
).enableRLS();

export type SeasonCard = typeof seasonCards.$inferSelect;
