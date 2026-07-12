/**
 * Database Seeding Module
 *
 * This module provides utilities for seeding the database with NFL data
 * for development and testing environments.
 *
 * Usage:
 *   import { seedAll, seedStadiums, seedTeams, seedPlayers } from './seeds';
 *
 * CLI:
 *   npm run db:seed          - Seed all data
 *   npm run db:seed:fresh    - Clear and reseed all data
 *   npm run db:seed:verify   - Verify seed data counts
 */

export {
  seedAll,
  seedStadiums,
  seedTeams,
  seedPlayers,
  seedSeasons,
  seedTeamStats,
  clearAllData,
  verifySeedData,
  type SeederOptions,
  type SeederResult,
} from './seeder';

export {
  stadiumsData,
  teamsData,
  generateAllPlayers,
  generateTeamRoster,
  teamIds,
  seasonsData,
  generateSeasons,
  generateTeamStats,
} from './data/data';
