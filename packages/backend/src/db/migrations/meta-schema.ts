import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const migrationMeta = sqliteTable('__migration_meta', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  seedVersion: text('seed_version').notNull(),
  seedAppliedAt: text('seed_applied_at').notNull(),
  appVersion: text('app_version').notNull(),
  migrationVersion: text('migration_version').notNull(),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
});

export const appSettings = sqliteTable('__app_settings', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString()),
});
