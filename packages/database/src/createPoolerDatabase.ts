import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import * as schema from './schema/schema';
import type { PoolerDatabaseConnection, PoolerDatabaseOptions } from './types';

// pg reads sslmode=require as verify-full, and the Supabase pooler's certificate chain is not in
// Node's store; postgres.js, which the site used before, encrypts without verifying for it.
function connectionOf(url: string): pg.PoolConfig {
  const parsed = new URL(url);
  const sslmode = parsed.searchParams.get('sslmode');
  parsed.searchParams.delete('sslmode');
  const connectionString = parsed.toString();
  if (sslmode === 'require' || sslmode === 'prefer' || sslmode === 'allow') {
    return { connectionString, ssl: { rejectUnauthorized: false } };
  }
  return sslmode === 'verify-full' ? { connectionString, ssl: true } : { connectionString };
}

// Behind Supabase's transaction pooler: pg sends a query with parameters in one round trip, where
// postgres.js describes it first, and runs one query at a time per connection, as the pooler needs.
export function createPoolerDatabase(
  url: string,
  options: PoolerDatabaseOptions = {}
): PoolerDatabaseConnection {
  const pool = new pg.Pool({
    ...connectionOf(url),
    max: options.max ?? 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 5_000,
  });
  // A connection that drops is reported on the pool while idle and on its client while a
  // transaction holds it; an error event with no listener ends the process.
  const reportDrop = (error: Error) => {
    console.error('[database] A pooled connection failed:', error.message);
  };
  pool.on('error', reportDrop);
  pool.on('connect', (client) => client.on('error', reportDrop));
  return {
    db: drizzle(pool, { schema, ...(options.logger ? { logger: options.logger } : {}) }),
    pool,
    close: () => pool.end(),
  };
}
