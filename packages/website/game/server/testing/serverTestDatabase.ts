import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { TestDatabaseOptions } from '@endzone/database/testing/types';
import type { Database } from '@endzone/database/types';

let current: Database | null = null;

export async function openServerTestDatabase(options?: TestDatabaseOptions): Promise<Database> {
  current = await createTestDatabase(options);
  return current;
}

export const serverTestDatabaseModule = {
  getDatabase(): Database {
    if (current === null) {
      throw new Error('No test database: call openServerTestDatabase() first.');
    }
    return current;
  },
};
