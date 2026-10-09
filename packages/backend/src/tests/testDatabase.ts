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

import { closeDatabase, initDatabase, type Database } from '@/db/connection';
import * as schema from '@/db/schema/schema';
import { games, players, seasons, stadiums, teamStats, teams } from '@/db/schema/schema';
import { SUPABASE_PLATFORM_STUBS } from '@/tests/supabasePlatformStubs';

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

/**
 * Creates a fresh database with every migration applied.
 *
 * @param options.seed - When true (default), keeps the season, standings and schedule the
 *   migrations bring. Set to false when a suite inserts its own fixtures.
 * @param options.referenceData - Keeps the teams, stadiums and players the migrations bring.
 *   Defaults to `seed`, so an unseeded database is empty and a suite's own teams don't collide.
 */
export async function initTestDatabase(
  options: { seed?: boolean; referenceData?: boolean } = {}
): Promise<Database> {
  const { seed = true, referenceData = seed } = options;

  await closeDatabase();
  await client?.close();

  client = new PGlite();
  await client.exec(SUPABASE_PLATFORM_STUBS);
  for (const migration of readMigrations()) {
    await client.exec(migration);
  }

  const db = drizzle(client, { schema });
  initDatabase({ client: db });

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
