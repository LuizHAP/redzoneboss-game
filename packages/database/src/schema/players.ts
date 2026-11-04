import { sql } from 'drizzle-orm';
import { pgTable, text, integer, doublePrecision, boolean, index } from 'drizzle-orm/pg-core';

import { careers } from './careers';
import { enumCheck } from './enumCheck';
import { teams } from './teams';

export const positions = [
  'QB',
  'RB',
  'FB',
  'WR',
  'TE',
  'LT',
  'LG',
  'C',
  'RG',
  'RT',
  'DE',
  'DT',
  'NT',
  'OLB',
  'ILB',
  'MLB',
  'CB',
  'FS',
  'SS',
  'K',
  'P',
  'LS',
] as const;

export const playerStatuses = [
  'active',
  'inactive',
  'injured_reserve',
  'practice_squad',
  'free_agent',
  'suspended',
  'retired',
] as const;

export const players = pgTable(
  'players',
  {
    id: text('id').primaryKey(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    position: text('position', { enum: positions }).notNull(),
    teamId: text('team_id').references(() => teams.id),
    number: integer('number').notNull(),
    age: integer('age').notNull(),
    height: integer('height').notNull(), // in inches
    weight: integer('weight').notNull(), // in pounds
    college: text('college').notNull(),
    photoUrl: text('photo_url'),
    experience: integer('experience').notNull().default(0), // years in league
    overallRating: integer('overall_rating').notNull(),
    salary: doublePrecision('salary').notNull(), // in dollars
    contractYears: integer('contract_years').notNull(),
    status: text('status', { enum: playerStatuses }).notNull().default('active'),
    isStarter: boolean('is_starter').notNull().default(false),
    depthChartPosition: integer('depth_chart_position').default(1),
    // Set on a rookie one career's offseason generated; null for the league's players.
    careerId: text('career_id').references(() => careers.id),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    positionCheck: enumCheck('players_position_check', table.position, positions),
    statusCheck: enumCheck('players_status_check', table.status, playerStatuses),
    careerIndex: index('players_career_idx').on(table.careerId),
  })
).enableRLS();

export type Player = typeof players.$inferSelect;
export type NewPlayer = typeof players.$inferInsert;
