#!/usr/bin/env tsx
/**
 * Writes the players' photo links into a new Supabase migration, from the roster file of the nflverse
 * folder the owner downloaded (specs/060-real-rosters/quickstart.md). Never reaches the network.
 *
 * Usage: yarn db:player-photos <folder>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildPlayerPhotosSql, playerPhotosOf } from './buildPlayerPhotosSql';
import { currentRoster } from '../realRosters/currentRoster';
import { readCsvGz } from '../realRosters/readCsvGz';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../../supabase/migrations'
);

const folder = process.argv[2];
if (folder === undefined) {
  console.error('Usage: yarn db:player-photos <folder with roster_2026.csv.gz>');
  process.exit(1);
}

const roster = currentRoster(
  readCsvGz(fs.readFileSync(path.join(path.resolve(folder), 'roster_2026.csv.gz')))
);
const photos = playerPhotosOf(roster);
const header = [
  '-- The players photo links, written by packages/tools/src/db/playerPhotos/exportPlayerPhotos.ts',
  `-- from roster_2026.csv.gz (${photos.length} of ${roster.length} players on a roster).`,
  '',
  '',
].join('\n');
const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const file = path.join(MIGRATIONS_DIR, `${timestamp}_player_photos.sql`);
fs.writeFileSync(file, header + buildPlayerPhotosSql(photos), { flag: 'wx' });
console.log(
  `Wrote ${path.relative(process.cwd(), file)}: ${photos.length} of ${roster.length} players have a photo.`
);
