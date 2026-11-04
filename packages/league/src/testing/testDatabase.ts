import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { TestDatabaseOptions } from '@endzone/database/testing/types';
import type { Database } from '@endzone/database/types';

export type { Database } from '@endzone/database/types';

let current: Database | null = null;

export async function initTestDatabase(options: TestDatabaseOptions = {}): Promise<Database> {
  current = await createTestDatabase(options);
  return current;
}

export function getDatabase(): Database | null {
  return current;
}

export function requireDatabase(): Database {
  if (current === null) {
    throw new Error('Database not initialized');
  }
  return current;
}

export async function closeDatabase(): Promise<void> {
  current = null;
}
