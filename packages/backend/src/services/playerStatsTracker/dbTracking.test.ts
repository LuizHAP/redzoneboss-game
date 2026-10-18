/**
 * PlayerStatsTrackerService database tests
 *
 * Regression tests for two bugs that corrupted season totals:
 *  1. batchUpdateStats double-counted the FIRST update for a player/season
 *     (values were inserted AND then incremented again)
 *  2. incrementGamesPlayed inserted 0 for a brand-new row, so a player's
 *     first game was never counted
 */
import { players, playerStats, seasons } from '@endzone/database/schema/schema';
import { playerStatsTrackerService } from '@endzone/league/services/playerStatsTracker/playerStatsTracker';
import { eq, and } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { getDatabase, closeDatabase, requireDatabase } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

async function seedPlayersAndSeason(): Promise<void> {
  const db = getDatabase()!;
  const player = (id: string, position: 'QB' | 'RB') => ({
    id,
    firstName: 'First',
    lastName: id,
    position,
    number: 12,
    age: 26,
    height: 74,
    weight: 220,
    college: 'State',
    overallRating: 75,
    salary: 1000000,
    contractYears: 3,
  });
  await db.insert(players).values([player('qb-1', 'QB'), player('rb-1', 'RB')]);
  await db.insert(seasons).values({ id: 'season-1', year: 2026, name: '2026 Season' });
}

async function getStats(playerId: string, seasonId: string) {
  const db = getDatabase()!;
  const rows = await db
    .select()
    .from(playerStats)
    .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)));
  return rows[0];
}

describe('PlayerStatsTrackerService (database)', () => {
  beforeEach(async () => {
    await initTestDatabase({ seed: false });
    await seedPlayersAndSeason();
  });

  afterEach(async () => {
    await closeDatabase();
  });

  describe('batchUpdateStats', () => {
    it('does NOT double count the first update for a new player/season', async () => {
      await playerStatsTrackerService.batchUpdateStats(
        'qb-1',
        'season-1',
        {
          attempts: 1,
          completions: 1,
          passingYards: 25,
        },
        requireDatabase()
      );

      const stats = await getStats('qb-1', 'season-1');
      expect(stats?.attempts).toBe(1);
      expect(stats?.completions).toBe(1);
      expect(stats?.passingYards).toBe(25);
    });

    it('accumulates across multiple updates (play by play)', async () => {
      await playerStatsTrackerService.batchUpdateStats(
        'qb-1',
        'season-1',
        {
          attempts: 1,
          completions: 1,
          passingYards: 25,
        },
        requireDatabase()
      );
      await playerStatsTrackerService.batchUpdateStats(
        'qb-1',
        'season-1',
        {
          attempts: 1,
          passingYards: 0,
        },
        requireDatabase()
      );
      await playerStatsTrackerService.batchUpdateStats(
        'qb-1',
        'season-1',
        {
          attempts: 1,
          completions: 1,
          passingYards: 40,
          passingTouchdowns: 1,
        },
        requireDatabase()
      );

      const stats = await getStats('qb-1', 'season-1');
      expect(stats?.attempts).toBe(3);
      expect(stats?.completions).toBe(2);
      expect(stats?.passingYards).toBe(65);
      expect(stats?.passingTouchdowns).toBe(1);
    });
  });

  describe('incrementGamesPlayed', () => {
    it('counts the FIRST game for a brand-new player/season row', async () => {
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1', requireDatabase());

      const stats = await getStats('rb-1', 'season-1');
      expect(stats?.gamesPlayed).toBe(1);
    });

    it('accumulates games week over week', async () => {
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1', requireDatabase());
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1', requireDatabase());
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1', requireDatabase());

      const stats = await getStats('rb-1', 'season-1');
      expect(stats?.gamesPlayed).toBe(3);
    });
  });
});
