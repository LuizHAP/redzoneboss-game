export interface TestDatabaseOptions {
  /** When true (default), keeps the season, standings and schedule the migrations bring. */
  seed?: boolean;
  /**
   * Keeps the teams, stadiums and players the migrations bring. Defaults to `seed`, so an
   * unseeded database is empty and a suite's own teams don't collide.
   */
  referenceData?: boolean;
}
