/**
 * Test database helper
 *
 * Builds a fresh in-memory Postgres (PGlite) from the same supabase/migrations files the real
 * database gets, so tests need no database server and always run against the current schema.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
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

// Every test file runs in its own process, so the migrated database is kept on disk for the next
// ones; the key changes with any migration or PGlite upgrade.
const TEMPLATE_DIR = path.join(os.tmpdir(), 'endzone-test-database');

let client: PGlite | null = null;
let migrations: string[] | null = null;
let templateFile: string | null = null;

function readMigrations(): string[] {
  migrations ??= fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((name) => fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
  return migrations;
}

function templatePath(): string {
  if (templateFile !== null) return templateFile;
  const pglite = path.join(
    path.dirname(createRequire(import.meta.url).resolve('@electric-sql/pglite')),
    '../package.json'
  );
  const hash = createHash('sha256').update(fs.readFileSync(pglite)).update(SUPABASE_PLATFORM_STUBS);
  for (const migration of readMigrations()) hash.update(migration);
  templateFile = path.join(TEMPLATE_DIR, `${hash.digest('hex').slice(0, 16)}.tar`);
  return templateFile;
}

async function buildTemplate(): Promise<Blob> {
  const builder = new PGlite();
  await builder.exec(SUPABASE_PLATFORM_STUBS);
  for (const migration of readMigrations()) {
    await builder.exec(migration);
  }
  const dump = await builder.dumpDataDir('none');
  await builder.close();
  return dump;
}

async function migratedTemplate(): Promise<Blob> {
  const file = templatePath();
  if (fs.existsSync(file)) return new Blob([fs.readFileSync(file)]);
  const dump = await buildTemplate();
  fs.mkdirSync(TEMPLATE_DIR, { recursive: true });
  const partial = `${file}.${process.pid}`;
  fs.writeFileSync(partial, Buffer.from(await dump.arrayBuffer()));
  fs.renameSync(partial, file);
  return dump;
}

// One PGlite at a time: creating a database closes the previous one.
export async function createTestDatabase(options: TestDatabaseOptions = {}): Promise<Database> {
  const { seed = true, referenceData = seed, logger, from } = options;

  await client?.close();

  client = new PGlite({ loadDataDir: from ?? (await migratedTemplate()) });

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

/** The open test database as it stands, to start others from it with `createTestDatabase({ from })`. */
export async function snapshotTestDatabase(): Promise<Blob> {
  if (client === null) throw new Error('No test database is open');
  return client.dumpDataDir('none');
}
