import { createDatabase } from '@endzone/database/createDatabase';
import type { Database, DatabaseConnection } from '@endzone/database/types';

export type { Database } from '@endzone/database/types';

export interface DatabaseConfig {
  url?: string;
  client?: Database;
}

let db: Database | null = null;
let connection: DatabaseConnection | null = null;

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

  connection = createDatabase(url, { max: 10 });
  db = connection.db;

  console.log(`[Database] Connected to ${new URL(url).host}`);

  return db;
}

export function getDatabase(): Database | null {
  return db;
}

export function requireDatabase(): Database {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

export async function closeDatabase(): Promise<void> {
  const open = connection;
  db = null;
  connection = null;

  if (open) {
    await open.close();
    console.log('[Database] Connection closed');
  }
}
