/**
 * Test database helper
 *
 * Provides a hermetic, fully-migrated in-memory database for test suites.
 * It runs the real migration files (via runMigrations) instead of hard-coding
 * migration filenames or relying on a pre-existing file DB, so it stays correct
 * when migrations are added or renamed and never depends on the working
 * directory.
 */
import { initDatabase, getDatabase, closeDatabase } from '@/db/connection';
import { runMigrations } from '@/db/migrations/migrate';
import { seedDatabase } from '@/db/seed';

type Database = NonNullable<ReturnType<typeof getDatabase>>;

/**
 * Creates a fresh in-memory database with the full schema applied.
 *
 * @param options.seed - When true (default), also loads the standard seed data
 *   (stadiums, teams, players, seasons). Set to false when a suite inserts its
 *   own fixtures.
 * @returns the initialized Drizzle database instance.
 */
export async function initTestDatabase(options: { seed?: boolean } = {}): Promise<Database> {
  const { seed = true } = options;

  // Start from a clean singleton so we never inherit another suite's connection.
  closeDatabase();
  initDatabase({ inMemory: true });

  // Apply the real migrations to build the schema.
  await runMigrations();

  if (seed) {
    await seedDatabase();
  }

  const db = getDatabase();
  if (!db) {
    throw new Error('Test database failed to initialize');
  }
  return db;
}
