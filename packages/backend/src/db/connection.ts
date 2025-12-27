import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'path';
import fs from 'fs';
import * as schema from './schema';

// Default database path - can be overridden via environment variable
const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'endzone.db');

let db: ReturnType<typeof drizzle> | null = null;
let sqlite: Database.Database | null = null;

export interface DatabaseConfig {
  dbPath?: string;
  inMemory?: boolean;
}

/**
 * Initialize the database connection
 * @param config - Configuration options for the database
 * @returns The drizzle database instance
 */
export function initDatabase(config: DatabaseConfig = {}): ReturnType<typeof drizzle> {
  if (db) {
    return db;
  }

  const dbPath = config.dbPath || process.env.DATABASE_PATH || DEFAULT_DB_PATH;

  // Ensure the data directory exists
  if (!config.inMemory) {
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  // Create the SQLite connection
  sqlite = config.inMemory
    ? new Database(':memory:')
    : new Database(dbPath);

  // Enable foreign keys
  sqlite.pragma('foreign_keys = ON');

  // Enable WAL mode for better concurrent read performance
  if (!config.inMemory) {
    sqlite.pragma('journal_mode = WAL');
  }

  // Create the drizzle instance with schema
  db = drizzle(sqlite, { schema });

  console.log(`[Database] Connected to ${config.inMemory ? 'in-memory database' : dbPath}`);

  return db;
}

/**
 * Get the current database instance
 * @returns The drizzle database instance or null if not initialized
 */
export function getDatabase(): ReturnType<typeof drizzle> | null {
  return db;
}

/**
 * Get the raw SQLite database instance
 * @returns The better-sqlite3 database instance or null if not initialized
 */
export function getSqlite(): Database.Database | null {
  return sqlite;
}

/**
 * Close the database connection
 */
export function closeDatabase(): void {
  if (sqlite) {
    sqlite.close();
    sqlite = null;
    db = null;
    console.log('[Database] Connection closed');
  }
}

/**
 * Execute raw SQL (useful for migrations and testing)
 * @param sql - The SQL statement to execute
 */
export function executeRaw(sql: string): void {
  if (!sqlite) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  sqlite.exec(sql);
}

export { db };
export type { Database };
