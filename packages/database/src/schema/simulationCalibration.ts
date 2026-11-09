import { sql } from 'drizzle-orm';
import { check, jsonb, pgTable, text } from 'drizzle-orm/pg-core';

// One row per group of the simulation's tuning numbers, as the constants have them. A game reads
// all of them once when it starts; only the database owner changes them.
export const simulationCalibration = pgTable(
  'simulation_calibration',
  {
    groupKey: text('group_key').primaryKey(),
    values: jsonb('values').notNull(),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => [
    check(
      'simulation_calibration_values_object_check',
      sql`jsonb_typeof(${table.values}) = 'object'`
    ),
  ]
).enableRLS();

export type SimulationCalibrationRow = typeof simulationCalibration.$inferSelect;
