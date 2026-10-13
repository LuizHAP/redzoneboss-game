#!/usr/bin/env tsx
/**
 * Writes the real rosters into a new Supabase migration, from a folder of nflverse files the owner
 * approved and downloaded (specs/060-real-rosters/quickstart.md). Never reaches the network.
 *
 * Usage: yarn db:real-rosters <folder>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildRealRosters } from './buildRealRosters';
import { buildRealRostersSql } from './buildRealRostersSql';
import { importReport } from './importReport';
import { readSources, SOURCE_FILES } from './sourceFiles';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../../supabase/migrations'
);

const folder = process.argv[2];
if (folder === undefined) {
  console.error('Usage: yarn db:real-rosters <folder with the nflverse files>');
  process.exit(1);
}

try {
  const result = buildRealRosters(await readSources(path.resolve(folder)));
  const header = [
    '-- The real rosters, written by packages/backend/src/db/realRosters/exportRealRosters.ts from',
    `-- nflverse files (${SOURCE_FILES.join(', ')}).`,
    `-- Source date: ${result.sourceDate.toISOString()}; ${result.players.length} players.`,
    '',
    '',
  ].join('\n');
  const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const file = path.join(MIGRATIONS_DIR, `${timestamp}_real_rosters.sql`);
  fs.writeFileSync(file, header + buildRealRostersSql(result.players), { flag: 'wx' });
  console.log(importReport(result));
  console.log(`Wrote ${path.relative(process.cwd(), file)}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
