#!/usr/bin/env tsx
/**
 * Writes the demo match's two teams and their rosters into the website's server data folder.
 *
 * Usage: yarn db:demo-match
 *
 * Builds a PGlite database from supabase/migrations, so it needs no Docker and gives the same
 * files on every machine. Run it again when the rosters or the city-only names change.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createTestDatabase } from '@endzone/database/testing/testDatabase';

import { buildDemoMatch } from './buildDemoMatch';

const DATA_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../website/game/server/demo/data'
);

const { teams, rosters } = await buildDemoMatch(await createTestDatabase());
fs.mkdirSync(DATA_DIR, { recursive: true });
for (const [name, value] of [
  ['demoTeams.json', teams],
  ['demoRosters.json', rosters],
] as const) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  fs.writeFileSync(path.join(DATA_DIR, name), text);
  console.log(
    `Wrote ${path.relative(process.cwd(), path.join(DATA_DIR, name))} (${text.length} bytes)`
  );
}
process.exit(0);
