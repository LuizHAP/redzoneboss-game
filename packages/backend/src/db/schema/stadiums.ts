import { sql } from 'drizzle-orm';
import { pgTable, text, integer } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';

const surfaceTypes = ['grass', 'turf'] as const;
const roofTypes = ['open', 'dome', 'retractable'] as const;

export const stadiums = pgTable(
  'stadiums',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    capacity: integer('capacity').notNull(),
    surfaceType: text('surface_type', { enum: surfaceTypes }).notNull(),
    roofType: text('roof_type', { enum: roofTypes }).notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    surfaceTypeCheck: enumCheck('stadiums_surface_type_check', table.surfaceType, surfaceTypes),
    roofTypeCheck: enumCheck('stadiums_roof_type_check', table.roofType, roofTypes),
  })
).enableRLS();

export type Stadium = typeof stadiums.$inferSelect;
export type NewStadium = typeof stadiums.$inferInsert;
