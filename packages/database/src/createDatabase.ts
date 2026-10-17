import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema/schema';
import type { DatabaseConnection, DatabaseOptions } from './types';

export function createDatabase(url: string, options: DatabaseOptions = {}): DatabaseConnection {
  const sql = postgres(url, { connect_timeout: 5, onnotice: () => {}, ...options });
  return { db: drizzle(sql, { schema }), close: () => sql.end() };
}
