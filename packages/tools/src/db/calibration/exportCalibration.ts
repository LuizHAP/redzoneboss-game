#!/usr/bin/env tsx
/**
 * Writes the simulation's default calibration into a new Supabase migration.
 *
 * Usage: yarn db:calibration
 *
 * Applied migrations are never edited: a new default group, or a new number in one, is a new
 * export into a new file. Rows the owner tuned stay, because an insert never overwrites one.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCalibrationSql } from './buildCalibrationSql';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../../supabase/migrations'
);

const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const file = path.join(MIGRATIONS_DIR, `${timestamp}_simulation_calibration_rows.sql`);
const header = [
  '-- The simulation calibration, written by',
  '-- packages/tools/src/db/calibration/exportCalibration.ts.',
  '',
  '',
].join('\n');

fs.writeFileSync(file, header + buildCalibrationSql(), { flag: 'wx' });
console.log(`Wrote ${path.relative(process.cwd(), file)}`);
