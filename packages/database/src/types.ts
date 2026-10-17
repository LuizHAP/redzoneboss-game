import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type postgres from 'postgres';

import type * as schema from './schema/schema';

// The shared base of the postgres-js and PGlite drivers, so tests can inject PGlite and every
// repository accepts a transaction too.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export type DatabaseOptions = Pick<
  postgres.Options<Record<string, postgres.PostgresType>>,
  'max' | 'prepare' | 'idle_timeout' | 'connect_timeout'
>;

export interface DatabaseConnection {
  db: Database;
  close: () => Promise<void>;
}
