import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { players } from './players';
import { seasons } from './seasons';
import { teams } from './teams';

export const tradeProposers = ['coach', 'ai'] as const;
export const tradeStatuses = ['pending', 'accepted', 'declined', 'expired'] as const;

// A trade between the career's team and another team: the coach's accepted trades and the AI's
// proposals. A refused coach trade is never saved.
export const careerTrades = pgTable(
  'career_trades',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    week: integer('week').notNull(),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    proposedBy: text('proposed_by', { enum: tradeProposers }).notNull(),
    status: text('status', { enum: tradeStatuses }).notNull().default('pending'),
    expiresAfterWeek: integer('expires_after_week'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    decidedAt: text('decided_at'),
  },
  (table) => [
    enumCheck('career_trades_proposed_by_check', table.proposedBy, tradeProposers),
    enumCheck('career_trades_status_check', table.status, tradeStatuses),
    check(
      'career_trades_coach_accepted_check',
      sql`${table.proposedBy} <> 'coach' OR ${table.status} = 'accepted'`
    ),
    index('career_trades_career_status_idx').on(table.careerId, table.status),
  ]
).enableRLS();

export const careerTradePlayers = pgTable(
  'career_trade_players',
  {
    tradeId: text('trade_id')
      .notNull()
      .references(() => careerTrades.id, { onDelete: 'cascade' }),
    playerId: text('player_id')
      .notNull()
      .references(() => players.id),
    fromTeamId: text('from_team_id')
      .notNull()
      .references(() => teams.id),
  },
  (table) => [
    primaryKey({ columns: [table.tradeId, table.playerId] }),
    index('career_trade_players_player_id_idx').on(table.playerId),
  ]
).enableRLS();

export type CareerTrade = typeof careerTrades.$inferSelect;
export type CareerTradePlayer = typeof careerTradePlayers.$inferSelect;
