/**
 * PlayerStatsTrackerService database tests
 *
 * Regression tests for two bugs that corrupted season totals:
 *  1. batchUpdateStats double-counted the FIRST update for a player/season
 *     (values were inserted AND then incremented again)
 *  2. incrementGamesPlayed inserted 0 for a brand-new row, so a player's
 *     first game was never counted
 */
import { eq, and } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { playerStatsTrackerService } from './playerStatsTracker';

import { getDatabase, initDatabase, executeRaw, closeDatabase } from '@/db/connection';
import { playerStats } from '@/db/schema/schema';

function createSchema(): void {
  executeRaw(`
    CREATE TABLE player_stats (
      player_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      games_played INTEGER NOT NULL DEFAULT 0,
      passing_yards INTEGER DEFAULT 0,
      passing_touchdowns INTEGER DEFAULT 0,
      interceptions INTEGER DEFAULT 0,
      completions INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0,
      rushing_yards INTEGER DEFAULT 0,
      rushing_touchdowns INTEGER DEFAULT 0,
      carries INTEGER DEFAULT 0,
      receiving_yards INTEGER DEFAULT 0,
      receiving_touchdowns INTEGER DEFAULT 0,
      receptions INTEGER DEFAULT 0,
      targets INTEGER DEFAULT 0,
      tackles INTEGER DEFAULT 0,
      sacks INTEGER DEFAULT 0,
      forced_fumbles INTEGER DEFAULT 0,
      defensive_interceptions INTEGER DEFAULT 0,
      field_goals_made INTEGER DEFAULT 0,
      field_goals_attempted INTEGER DEFAULT 0,
      extra_points_made INTEGER DEFAULT 0,
      extra_points_attempted INTEGER DEFAULT 0,
      punts INTEGER DEFAULT 0,
      punt_yards INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (player_id, season_id)
    );
  `);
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
  beforeEach(() => {
    closeDatabase();
    initDatabase({ inMemory: true });
    createSchema();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('batchUpdateStats', () => {
    it('does NOT double count the first update for a new player/season', async () => {
      await playerStatsTrackerService.batchUpdateStats('qb-1', 'season-1', {
        attempts: 1,
        completions: 1,
        passingYards: 25,
      });

      const stats = await getStats('qb-1', 'season-1');
      expect(stats?.attempts).toBe(1);
      expect(stats?.completions).toBe(1);
      expect(stats?.passingYards).toBe(25);
    });

    it('accumulates across multiple updates (play by play)', async () => {
      await playerStatsTrackerService.batchUpdateStats('qb-1', 'season-1', {
        attempts: 1,
        completions: 1,
        passingYards: 25,
      });
      await playerStatsTrackerService.batchUpdateStats('qb-1', 'season-1', {
        attempts: 1,
        passingYards: 0,
      });
      await playerStatsTrackerService.batchUpdateStats('qb-1', 'season-1', {
        attempts: 1,
        completions: 1,
        passingYards: 40,
        passingTouchdowns: 1,
      });

      const stats = await getStats('qb-1', 'season-1');
      expect(stats?.attempts).toBe(3);
      expect(stats?.completions).toBe(2);
      expect(stats?.passingYards).toBe(65);
      expect(stats?.passingTouchdowns).toBe(1);
    });
  });

  describe('incrementGamesPlayed', () => {
    it('counts the FIRST game for a brand-new player/season row', async () => {
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1');

      const stats = await getStats('rb-1', 'season-1');
      expect(stats?.gamesPlayed).toBe(1);
    });

    it('accumulates games week over week', async () => {
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1');
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1');
      await playerStatsTrackerService.incrementGamesPlayed('rb-1', 'season-1');

      const stats = await getStats('rb-1', 'season-1');
      expect(stats?.gamesPlayed).toBe(3);
    });
  });
});
