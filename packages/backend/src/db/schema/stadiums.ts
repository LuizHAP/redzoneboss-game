import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const stadiums = sqliteTable('stadiums', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  capacity: integer('capacity').notNull(),
  surfaceType: text('surface_type', { enum: ['grass', 'turf'] }).notNull(),
  roofType: text('roof_type', { enum: ['open', 'dome', 'retractable'] }).notNull(),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export type Stadium = typeof stadiums.$inferSelect;
export type NewStadium = typeof stadiums.$inferInsert;
