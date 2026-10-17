import { sql } from 'drizzle-orm';
import { pgTable, text } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { stadiums } from './stadiums';

const conferences = ['AFC', 'NFC'] as const;
const divisions = ['North', 'South', 'East', 'West'] as const;

export const teams = pgTable(
  'teams',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    city: text('city').notNull(),
    abbreviation: text('abbreviation').notNull().unique(),
    conference: text('conference', { enum: conferences }).notNull(),
    division: text('division', { enum: divisions }).notNull(),
    logoUrl: text('logo_url'),
    primaryColor: text('primary_color').notNull(),
    secondaryColor: text('secondary_color').notNull(),
    stadiumId: text('stadium_id')
      .notNull()
      .references(() => stadiums.id),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    conferenceCheck: enumCheck('teams_conference_check', table.conference, conferences),
    divisionCheck: enumCheck('teams_division_check', table.division, divisions),
  })
).enableRLS();

export type Team = typeof teams.$inferSelect;
export type NewTeam = typeof teams.$inferInsert;
