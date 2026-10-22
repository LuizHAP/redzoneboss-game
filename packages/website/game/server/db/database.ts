import 'server-only';

import { createPoolerDatabase } from '@endzone/database/createPoolerDatabase';
import type { Database, DatabaseConnection } from '@endzone/database/types';
import { attachDatabasePool } from '@vercel/functions';

import { queryCountLogger } from '@game/server/telemetry/queryCount';

// Requests that share a Fluid instance share its pool, so one connection would queue them all.
const POOL_SIZE = 5;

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
    const connection = createPoolerDatabase(url, { max: POOL_SIZE, logger: queryCountLogger });
    // Closes the idle connections before Vercel suspends the instance.
    attachDatabasePool(connection.pool);
    store.gameDatabase = connection;
  }
  return store.gameDatabase.db;
}
