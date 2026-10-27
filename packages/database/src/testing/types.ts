import type { Logger } from 'drizzle-orm/logger';

export interface TestDatabaseOptions {
  logger?: Logger;
  /** A snapshot of another test database to start from, instead of the migrated template. */
  from?: Blob;
  /** When true (default), keeps the season, standings and schedule the migrations bring. */
  seed?: boolean;
  /**
   * Keeps the teams, stadiums and players the migrations bring. Defaults to `seed`, so an
   * unseeded database is empty and a suite's own teams don't collide.
   */
  referenceData?: boolean;
}
