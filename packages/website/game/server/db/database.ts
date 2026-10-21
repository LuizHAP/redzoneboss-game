import 'server-only';

import { createDatabase } from '@endzone/database/createDatabase';
import type { Database, DatabaseConnection } from '@endzone/database/types';

// Supabase's transaction pooler lends a server connection per transaction, so prepared statements
// cannot be kept; one connection per instance, closed once idle, suits short-lived functions.
// The pooler never answers a query sent before the previous one answered, and postgres.js sends a
// query without parameters right behind another unless max_pipeline is 0 (1 still allows two).
const POOLER_OPTIONS = { prepare: false, max: 1, idle_timeout: 20, max_pipeline: 0 } as const;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

// Kept on globalThis so a development hot reload reuses the connection instead of opening another.
const store = globalThis as typeof globalThis & { gameDatabase?: DatabaseConnection };

function assertLocalDatabase(url: string): void {
  let host: string;
  try {
    host = new URL(url).hostname.replace(/^\[(.*)\]$/, '$1');
  } catch {
    throw new Error('Refusing to connect: DATABASE_URL is not a valid URL.');
  }
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `Refusing to connect: DATABASE_URL points to ${host}, not to this machine. Set the local values in .env.development.local at the repository root.`
    );
  }
}

export function getDatabase(): Database {
  if (store.gameDatabase === undefined) {
    const url = process.env.DATABASE_URL;
    if (url === undefined || url === '') {
      throw new Error('DATABASE_URL is not set. Set the local value in .env.development.local.');
    }
    if (process.env.NODE_ENV === 'development') {
      assertLocalDatabase(url);
    }
    store.gameDatabase = createDatabase(url, POOLER_OPTIONS);
  }
  return store.gameDatabase.db;
}
