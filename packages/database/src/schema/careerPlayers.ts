import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
} from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { playerStatuses, players } from './players';
import { teams } from './teams';

// A career's copy of the columns playing and aging can change; identity stays in players.
export const careerPlayers = pgTable(
  'career_players',
  {
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id),
    playerId: text('player_id')
      .notNull()
      .references(() => players.id),
    teamId: text('team_id').references(() => teams.id),
    status: text('status', { enum: playerStatuses }).notNull().default('active'),
    salary: doublePrecision('salary').notNull(),
    contractYears: integer('contract_years').notNull(),
    isStarter: boolean('is_starter').notNull().default(false),
    depthChartPosition: integer('depth_chart_position').default(1),
    // Null on a row the previous release wrote; readers fall back to players.
    age: integer('age'),
    experience: integer('experience'),
    overallRating: integer('overall_rating'),
    unsignedWeeks: integer('unsigned_weeks').notNull().default(0),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.careerId, table.playerId] }),
    teamIndex: index('career_players_career_team_idx').on(table.careerId, table.teamId),
    statusCheck: enumCheck('career_players_status_check', table.status, playerStatuses),
  })
).enableRLS();

export type CareerPlayer = typeof careerPlayers.$inferSelect;
export type NewCareerPlayer = typeof careerPlayers.$inferInsert;
