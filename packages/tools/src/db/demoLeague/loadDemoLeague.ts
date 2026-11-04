#!/usr/bin/env tsx
/**
 * Loads the fictional demo league into the local database for marketing captures.
 * `yarn db:reset` brings the real league back.
 *
 * Usage: yarn db:demo-league
 */
import { applyDemoLeague } from './applyDemoLeague';

import { assertLocalServices } from '@/config/assertLocalServices';
import { loadEnvironment } from '@/config/loadEnvironment';
import { closeDatabase, initDatabase } from '@/db/connection';

try {
  loadEnvironment();
  assertLocalServices();
  const report = await applyDemoLeague(initDatabase());
  console.log(
    `Demo league loaded: teams ${report.teams}, stadiums ${report.stadiums}, players ${report.players}, seasons ${report.seasons}.`
  );
  console.log("Restart the site's dev server so it reads the new names.");
  console.log('yarn db:reset brings the real league back.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
