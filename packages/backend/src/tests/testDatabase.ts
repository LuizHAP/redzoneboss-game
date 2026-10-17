import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { TestDatabaseOptions } from '@endzone/database/testing/types';

import { closeDatabase, initDatabase, type Database } from '@/db/connection';

// The backend's services read the database through getDatabase(), so the test database becomes it.
export async function initTestDatabase(options: TestDatabaseOptions = {}): Promise<Database> {
  await closeDatabase();
  const db = await createTestDatabase(options);
  initDatabase({ client: db });
  return db;
}
