import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema/schema';

// The shared base of the postgres-js and PGlite drivers, so tests can inject PGlite and every
// repository accepts a transaction too.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DatabaseConfig {
  url?: string;
  client?: Database;
}

let db: Database | null = null;
let sqlClient: postgres.Sql | null = null;

export function initDatabase(config: DatabaseConfig = {}): Database {
  if (db) {
    return db;
  }

  if (config.client) {
    db = config.client;
    return db;
  }

  const url = config.url ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Set the local value in .env.development.local.');
  }

  sqlClient = postgres(url, { max: 10, connect_timeout: 5, onnotice: () => {} });
  db = drizzle(sqlClient, { schema });

  console.log(`[Database] Connected to ${new URL(url).host}`);

  return db;
}

export function getDatabase(): Database | null {
  return db;
}

export async function closeDatabase(): Promise<void> {
  const client = sqlClient;
  db = null;
  sqlClient = null;

  if (client) {
    await client.end();
    console.log('[Database] Connection closed');
  }
}
