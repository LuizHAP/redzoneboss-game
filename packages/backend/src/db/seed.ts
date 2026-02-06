/**
 * Database Seed Wrapper
 *
 * Provides a simple seedDatabase() function for tests and scripts.
 * Delegates to seedAll() from seeder.ts.
 */

import { seedAll } from './seeds/seeder';

/**
 * Seeds the database with initial data
 * @returns Promise that resolves when seeding is complete
 */
export async function seedDatabase(): Promise<void> {
  const result = await seedAll({
    clearExisting: false,
    verbose: false,
  });

  if (!result.success) {
    throw new Error(`Seeding failed: ${result.errors.join(', ')}`);
  }
}
