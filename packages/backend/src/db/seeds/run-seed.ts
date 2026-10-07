#!/usr/bin/env tsx
/**
 * Local fixtures seeder CLI
 *
 * Usage:
 *   yarn db:seed    - Seed the local test data (preserves existing)
 *   yarn db:reset   - Rebuild the local database from the migrations, then seed
 *
 * Reads DATABASE_URL from the repository's .env files (.env.development.local wins).
 */

import { seedLocalFixtures } from './seeder';

import { assertLocalServices } from '@/config/assertLocalServices';
import { loadEnvironment } from '@/config/loadEnvironment';
import { closeDatabase } from '@/db/connection';

async function main(): Promise<void> {
  loadEnvironment();
  assertLocalServices();

  console.log('=========================================');
  console.log('  NFL Data Seeder');
  console.log('=========================================\n');

  try {
    const seedResult = await seedLocalFixtures({ clearExisting: false, verbose: true });

    if (!seedResult.success) {
      console.error('\n❌ Seeding failed with errors:');
      seedResult.errors.forEach((err) => console.error(`   - ${err}`));
      process.exitCode = 1;
      return;
    }

    console.log('\n✅ Seeding completed successfully!');
    console.log(`   Duration: ${seedResult.duration}ms`);
  } finally {
    await closeDatabase();
  }
}

main().catch((err) => {
  console.error('\n❌ Error:', err);
  process.exit(1);
});
