import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

import { seasons } from './seasons';
import { stadiums } from './stadiums';
import { teams } from './teams';

export const games = sqliteTable('games', {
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
  status: text('status', { enum: ['scheduled', 'in_progress', 'completed', 'postponed'] })
    .notNull()
    .default('scheduled'),
  homeScore: integer('home_score').notNull().default(0),
  awayScore: integer('away_score').notNull().default(0),
  quarter: integer('quarter').notNull().default(0),
  timeRemaining: text('time_remaining').default('15:00'),
  possession: text('possession').references(() => teams.id),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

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

export const plays = sqliteTable('plays', {
  id: text('id').primaryKey(),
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
  isScoring: integer('is_scoring', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const teamGameStats = sqliteTable('team_game_stats', {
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
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Play = typeof plays.$inferSelect;
export type NewPlay = typeof plays.$inferInsert;
export type TeamGameStats = typeof teamGameStats.$inferSelect;
export type NewTeamGameStats = typeof teamGameStats.$inferInsert;
