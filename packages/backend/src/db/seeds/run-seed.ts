#!/usr/bin/env tsx
/**
 * NFL Data Seeding CLI
 *
 * Usage:
 *   npm run db:seed          - Seed all data (preserves existing)
 *   npm run db:seed:fresh    - Clear and reseed all data
 *   npm run db:seed:verify   - Verify seed data counts
 *
 * Options (via environment variables):
 *   DATABASE_PATH - Custom database path
 */

import { seedAll, verifySeedData, clearAllData } from './seeder';
import { initDatabase, closeDatabase } from '@/db/connection';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0] || 'seed';

  console.log('=========================================');
  console.log('  NFL Data Seeder');
  console.log('=========================================\n');

  try {
    switch (command) {
      case 'seed':
        console.log('Running seed (preserving existing data)...\n');
        const seedResult = await seedAll({
          clearExisting: false,
          verbose: true,
        });

        if (seedResult.success) {
          console.log('\n✅ Seeding completed successfully!');
          console.log(`   Duration: ${seedResult.duration}ms`);
        } else {
          console.error('\n❌ Seeding failed with errors:');
          seedResult.errors.forEach(err => console.error(`   - ${err}`));
          process.exit(1);
        }
        break;

      case 'fresh':
        console.log('Running fresh seed (clearing existing data first)...\n');
        const freshResult = await seedAll({
          clearExisting: true,
          verbose: true,
        });

        if (freshResult.success) {
          console.log('\n✅ Fresh seeding completed successfully!');
          console.log(`   Duration: ${freshResult.duration}ms`);
        } else {
          console.error('\n❌ Fresh seeding failed with errors:');
          freshResult.errors.forEach(err => console.error(`   - ${err}`));
          process.exit(1);
        }
        break;

      case 'verify':
        console.log('Verifying seed data...\n');
        initDatabase();
        const counts = await verifySeedData();

        console.log('Current data counts:');
        console.log(`   Stadiums:   ${counts.stadiums}`);
        console.log(`   Teams:      ${counts.teams}`);
        console.log(`   Players:    ${counts.players}`);
        console.log(`   Seasons:    ${counts.seasons}`);
        console.log(`   Team Stats: ${counts.teamStats}`);

        const expected = {
          stadiums: 32,
          teams: 32,
          players: 32 * 53, // 53-man roster per team
          seasons: 6,
          teamStats: 6 * 32, // 32 teams per season
        };

        console.log('\nExpected counts:');
        console.log(`   Stadiums:   ${expected.stadiums}`);
        console.log(`   Teams:      ${expected.teams}`);
        console.log(`   Players:    ${expected.players}`);
        console.log(`   Seasons:    ${expected.seasons}`);
        console.log(`   Team Stats: ${expected.teamStats}`);

        const isValid =
          counts.stadiums >= expected.stadiums &&
          counts.teams >= expected.teams &&
          counts.players >= expected.players;

        if (isValid) {
          console.log('\n✅ Data verification passed!');
        } else {
          console.log('\n⚠️  Some data may be missing. Run db:seed:fresh to reseed.');
        }
        break;

      case 'clear':
        console.log('Clearing all data...\n');
        initDatabase();
        await clearAllData(true);
        console.log('\n✅ All data cleared!');
        break;

      default:
        console.log('Available commands:');
        console.log('  seed   - Seed all data (preserves existing)');
        console.log('  fresh  - Clear and reseed all data');
        console.log('  verify - Verify seed data counts');
        console.log('  clear  - Clear all seeded data');
        console.log('\nUsage: npm run db:seed [command]');
    }
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  } finally {
    closeDatabase();
  }
}

main();
