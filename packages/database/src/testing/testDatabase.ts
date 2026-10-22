/**
 * Test database helper
 *
 * Builds a fresh in-memory Postgres (PGlite) from the same supabase/migrations files the real
 * database gets, so tests need no database server and always run against the current schema.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

import * as schema from '../schema/schema';
import { games, players, seasons, stadiums, teamStats, teams } from '../schema/schema';
import type { Database } from '../types';
import { SUPABASE_PLATFORM_STUBS } from './supabasePlatformStubs';
import type { TestDatabaseOptions } from './types';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../supabase/migrations'
);

let client: PGlite | null = null;
let migrations: string[] | null = null;

function readMigrations(): string[] {
  migrations ??= fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((name) => fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
  return migrations;
}

// One PGlite at a time: creating a database closes the previous one.
export async function createTestDatabase(options: TestDatabaseOptions = {}): Promise<Database> {
  const { seed = true, referenceData = seed, logger } = options;

  await client?.close();

  client = new PGlite();
  await client.exec(SUPABASE_PLATFORM_STUBS);
  for (const migration of readMigrations()) {
    await client.exec(migration);
  }

  const db = drizzle(client, { schema, ...(logger ? { logger } : {}) });

  if (!seed) {
    await db.delete(games);
    await db.delete(teamStats);
    await db.delete(seasons);
  }

  if (!referenceData) {
    await db.delete(players);
    await db.delete(teams);
    await db.delete(stadiums);
  }

  return db;
}
