#!/usr/bin/env tsx
/**
 * Writes the reference data (stadiums, teams, base roster) into a new Supabase migration.
 *
 * Usage: yarn db:reference-data
 *
 * Applied migrations are never edited: a change to the reference data is a new export into a new
 * file, which only needs the rows the earlier ones do not have.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildReferenceDataSql, REFERENCE_DATA_SEED } from './buildReferenceDataSql';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../../supabase/migrations'
);

const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const file = path.join(MIGRATIONS_DIR, `${timestamp}_reference_data.sql`);
const header = [
  '-- Stadiums, teams and the base roster, written by',
  `-- packages/backend/src/db/referenceData/exportReferenceData.ts with seed ${REFERENCE_DATA_SEED}.`,
  '',
  '',
].join('\n');

fs.writeFileSync(file, header + buildReferenceDataSql(), { flag: 'wx' });
console.log(`Wrote ${path.relative(process.cwd(), file)}`);
