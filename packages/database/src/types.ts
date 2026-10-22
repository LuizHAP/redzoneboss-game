import type { Logger } from 'drizzle-orm/logger';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type pg from 'pg';
import type postgres from 'postgres';

import type * as schema from './schema/schema';

// The shared base of the postgres-js and PGlite drivers, so tests can inject PGlite and every
// repository accepts a transaction too.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

// postgres.js reads max_pipeline (src/index.js) but its type definitions leave it out.
export type DatabaseOptions = Pick<
  postgres.Options<Record<string, postgres.PostgresType>>,
  'max' | 'prepare' | 'idle_timeout' | 'connect_timeout'
> & { max_pipeline?: number };

export interface DatabaseConnection {
  db: Database;
  close: () => Promise<void>;
}

export interface PoolerDatabaseOptions {
  max?: number;
  logger?: Logger;
}

export interface PoolerDatabaseConnection extends DatabaseConnection {
  pool: pg.Pool;
}
