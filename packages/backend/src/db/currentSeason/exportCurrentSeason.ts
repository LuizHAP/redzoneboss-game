#!/usr/bin/env tsx
/**
 * Writes the current season (the season, its zeroed standings and its schedule) into a new
 * Supabase migration.
 *
 * Usage: yarn workspace @endzone/backend run db:current-season
 *
 * Applied migrations are never edited: a later change to this season is a new migration.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCurrentSeasonSql, CURRENT_SEASON_SEED } from './buildCurrentSeasonSql';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../../supabase/migrations'
);

const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const file = path.join(MIGRATIONS_DIR, `${timestamp}_current_season.sql`);
const header = [
  '-- The 2026 season, its standings and its schedule, written by',
  `-- packages/backend/src/db/currentSeason/exportCurrentSeason.ts with seed ${CURRENT_SEASON_SEED}.`,
  '',
  '',
].join('\n');

fs.writeFileSync(file, header + buildCurrentSeasonSql(), { flag: 'wx' });
console.log(`Wrote ${path.relative(process.cwd(), file)}`);
