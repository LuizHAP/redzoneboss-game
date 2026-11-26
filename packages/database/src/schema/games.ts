import { sql } from 'drizzle-orm';
import { pgTable, text, integer, boolean, unique, index } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { seasons } from './seasons';
import { stadiums } from './stadiums';
import { teams } from './teams';

const gameStatuses = ['scheduled', 'in_progress', 'completed', 'postponed'] as const;

export const playoffRounds = ['wild_card', 'divisional', 'conference', 'super_bowl'] as const;

export const games = pgTable(
  'games',
  {
    id: text('id').primaryKey(),
    homeTeamId: text('home_team_id')
      .notNull()
      .references(() => teams.id),
    awayTeamId: text('away_team_id')
      .notNull()
      .references(() => teams.id),
    stadiumId: text('stadium_id')
      .notNull()
      .references(() => stadiums.id),
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    scheduledDate: text('scheduled_date').notNull(), // ISO date string
    week: integer('week').notNull(),
    status: text('status', { enum: gameStatuses }).notNull().default('scheduled'),
    homeScore: integer('home_score').notNull().default(0),
    awayScore: integer('away_score').notNull().default(0),
    quarter: integer('quarter').notNull().default(0),
    timeRemaining: text('time_remaining').default('15:00'),
    possession: text('possession').references(() => teams.id),
    // Null in the regular season.
    playoffRound: text('playoff_round', { enum: playoffRounds }),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    statusCheck: enumCheck('games_status_check', table.status, gameStatuses),
    playoffRoundCheck: enumCheck('games_playoff_round_check', table.playoffRound, playoffRounds),
    seasonRoundIndex: index('games_season_round_idx').on(table.seasonId, table.playoffRound),
  })
).enableRLS();

export const playTypes = [
  'run',
  'pass',
  'punt',
  'field_goal',
  'kickoff',
  'extra_point',
  'two_point_conversion',
  'kneel',
  'spike',
  'screen',
  'draw',
  'play_action',
  'qb_sneak',
] as const;

export const plays = pgTable(
  'plays',
  {
    id: text('id').primaryKey(),
    // Play order. created_at comes from now(), which is the same for every row of a transaction.
    sequence: integer('sequence').generatedAlwaysAsIdentity(),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id),
    quarter: integer('quarter').notNull(),
    time: text('time').notNull(),
    down: integer('down').notNull(),
    distance: integer('distance').notNull(),
    yardLine: integer('yard_line').notNull(),
    playType: text('play_type', { enum: playTypes }).notNull(),
    result: text('result').notNull(),
    yardsGained: integer('yards_gained').notNull().default(0),
    playerId: text('player_id'), // Primary player (QB for passes, rusher for runs, kicker for FGs)
    secondaryPlayerId: text('secondary_player_id'), // Receiver for passes
    defensivePlayerId: text('defensive_player_id'), // Tackler, pass rusher on a sack, or interceptor
    description: text('description').notNull(),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    isScoring: boolean('is_scoring').notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    playTypeCheck: enumCheck('plays_play_type_check', table.playType, playTypes),
    gameIndex: index('plays_game_id_idx').on(table.gameId),
  })
).enableRLS();

export const teamGameStats = pgTable(
  'team_game_stats',
  {
    id: text('id').primaryKey(),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    totalYards: integer('total_yards').notNull().default(0),
    passingYards: integer('passing_yards').notNull().default(0),
    rushingYards: integer('rushing_yards').notNull().default(0),
    passingTouchdowns: integer('passing_touchdowns').notNull().default(0),
    rushingTouchdowns: integer('rushing_touchdowns').notNull().default(0),
    receivingTouchdowns: integer('receiving_touchdowns').notNull().default(0),
    returnTouchdowns: integer('return_touchdowns').notNull().default(0),
    fieldGoalsMade: integer('field_goals_made').notNull().default(0),
    fieldGoalsAttempted: integer('field_goals_attempted').notNull().default(0),
    turnovers: integer('turnovers').notNull().default(0),
    timeOfPossession: text('time_of_possession').default('00:00'),
    firstDowns: integer('first_downs').notNull().default(0),
    thirdDownConversions: integer('third_down_conversions').notNull().default(0),
    thirdDownAttempts: integer('third_down_attempts').notNull().default(0),
    penalties: integer('penalties').notNull().default(0),
    penaltyYards: integer('penalty_yards').notNull().default(0),
    possessions: integer('possessions').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    gameTeamUnique: unique('team_game_stats_game_id_team_id_unique').on(table.gameId, table.teamId),
  })
).enableRLS();

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Play = typeof plays.$inferSelect;
export type NewPlay = typeof plays.$inferInsert;
export type TeamGameStats = typeof teamGameStats.$inferSelect;
export type NewTeamGameStats = typeof teamGameStats.$inferInsert;
