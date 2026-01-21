import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import * as schema from './schema';

const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'endzone.db');

let db: ReturnType<typeof drizzle> | null = null;
let sqlite: Database.Database | null = null;

export interface DatabaseConfig {
  dbPath?: string;
  inMemory?: boolean;
  isElectron?: boolean;
}

function getElectronUserDataPath(): string | null {
  try {
    const electronApp = require('electron').app; // eslint-disable-line @typescript-eslint/no-var-requires
    if (electronApp && process.env.ELECTRON_ENV === 'production') {
      return electronApp.getPath('userData');
    }
  } catch {
    // Electron not available in non-Electron environments
  }
  return null;
}

function resolveDbPath(config: DatabaseConfig = {}): string {
  if (config.dbPath) {
    return config.dbPath;
  }

  if (process.env.DATABASE_PATH) {
    return process.env.DATABASE_PATH;
  }

  if (config.isElectron || process.env.ELECTRON_ENV === 'production') {
    const electronPath = getElectronUserDataPath();
    if (electronPath) {
      return path.join(electronPath, 'database', 'endzone.db');
    }
  }

  return DEFAULT_DB_PATH;
}

export function initDatabase(config: DatabaseConfig = {}): ReturnType<typeof drizzle> {
  if (db) {
    return db;
  }

  const dbPath = resolveDbPath(config);

  if (!config.inMemory) {
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  sqlite = config.inMemory
    ? new Database(':memory:')
    : new Database(dbPath);

  sqlite.pragma('foreign_keys = ON');

  if (!config.inMemory) {
    sqlite.pragma('journal_mode = WAL');
  }

  db = drizzle(sqlite, { schema });

  console.log(`[Database] Connected to ${config.inMemory ? 'in-memory database' : dbPath}`);

  return db;
}

export function getDatabase(): ReturnType<typeof drizzle> | null {
  return db;
}

export function getSqlite(): Database.Database | null {
  return sqlite;
}

export function closeDatabase(): void {
  if (sqlite) {
    sqlite.close();
    sqlite = null;
    db = null;
    console.log('[Database] Connection closed');
  }
}

export function executeRaw(sql: string): void {
  if (!sqlite) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  sqlite.exec(sql);
}

export { db };
export type { Database };
