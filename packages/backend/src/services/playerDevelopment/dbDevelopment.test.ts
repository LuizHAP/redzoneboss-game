/**
 * PlayerDevelopmentService database tests
 *
 * Covers the two methods that talk to the database directly:
 *  - processAllPlayersSeasonDevelopment (player_stats INNER JOIN players)
 *  - applyAgingEffects (bulk age/experience bump + age-based OVR decline)
 *
 * These drive better-sqlite3's synchronous query builder. Both methods used to
 * `await` those synchronous calls; these tests pin the observable behavior so
 * dropping the `await` is provably inert.
 */
import { eq } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { playerDevelopmentService } from './playerDevelopment';

import { getDatabase, initDatabase, executeRaw, closeDatabase } from '@/db/connection';
import { players } from '@/db/schema/schema';

function createSchema(): void {
  executeRaw(`
    CREATE TABLE players (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      position TEXT NOT NULL,
      team_id TEXT,
      number INTEGER NOT NULL,
      age INTEGER NOT NULL,
      height INTEGER NOT NULL,
      weight INTEGER NOT NULL,
      college TEXT NOT NULL,
      experience INTEGER NOT NULL DEFAULT 0,
      overall_rating INTEGER NOT NULL,
      salary REAL NOT NULL,
      contract_years INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      is_starter INTEGER NOT NULL DEFAULT 0,
      depth_chart_position INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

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

interface PlayerSeed {
  id: string;
  position?: string;
  age: number;
  experience?: number;
  overallRating: number;
}

function insertPlayer({
  id,
  position = 'QB',
  age,
  experience = 5,
  overallRating,
}: PlayerSeed): void {
  executeRaw(`
    INSERT INTO players (
      id, first_name, last_name, position, number, age, height, weight,
      college, experience, overall_rating, salary, contract_years
    ) VALUES (
      '${id}', 'First', '${id}', '${position}', 12, ${age}, 74, 220,
      'State', ${experience}, ${overallRating}, 1000000, 3
    );
  `);
}

async function readPlayer(id: string) {
  const db = getDatabase()!;
  const rows = await db.select().from(players).where(eq(players.id, id));
  return rows[0];
}

describe('PlayerDevelopmentService (database)', () => {
  beforeEach(() => {
    closeDatabase();
    initDatabase({ inMemory: true });
    createSchema();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('applyAgingEffects', () => {
    it('increments age and experience for every player', async () => {
      insertPlayer({ id: 'young', age: 24, experience: 2, overallRating: 70 });

      await playerDevelopmentService.applyAgingEffects();

      const p = await readPlayer('young');
      expect(p?.age).toBe(25);
      expect(p?.experience).toBe(3);
    });

    it('leaves the OVR of an under-30 player untouched', async () => {
      insertPlayer({ id: 'young', age: 24, overallRating: 70 });

      await playerDevelopmentService.applyAgingEffects();

      expect((await readPlayer('young'))?.overallRating).toBe(70);
    });

    // Decline is keyed off the age AFTER the bulk increment, so the boundaries
    // below are 29->30 (-1), 32->33 (-2) and 34->35 (-3).
    it.each([
      { id: 'age30', startAge: 29, expectedAge: 30, decline: 1 },
      { id: 'age33', startAge: 32, expectedAge: 33, decline: 2 },
      { id: 'age35', startAge: 34, expectedAge: 35, decline: 3 },
    ])(
      'applies a -$decline OVR decline at age $expectedAge',
      async ({ id, startAge, expectedAge, decline }) => {
        insertPlayer({ id, age: startAge, overallRating: 80 });

        await playerDevelopmentService.applyAgingEffects();

        const p = await readPlayer(id);
        expect(p?.age).toBe(expectedAge);
        expect(p?.overallRating).toBe(80 - decline);
      }
    );

    it('floors a declining OVR at 40', async () => {
      insertPlayer({ id: 'ancient', age: 39, overallRating: 41 });

      await playerDevelopmentService.applyAgingEffects();

      expect((await readPlayer('ancient'))?.overallRating).toBe(40);
    });

    it('ages every player in a mixed roster in one pass', async () => {
      insertPlayer({ id: 'a', age: 24, overallRating: 70 });
      insertPlayer({ id: 'b', age: 32, overallRating: 80 });
      insertPlayer({ id: 'c', age: 34, overallRating: 90 });

      await playerDevelopmentService.applyAgingEffects();

      expect((await readPlayer('a'))?.overallRating).toBe(70);
      expect((await readPlayer('b'))?.overallRating).toBe(78);
      expect((await readPlayer('c'))?.overallRating).toBe(87);
    });

    it('is a no-op on an empty roster', async () => {
      await expect(playerDevelopmentService.applyAgingEffects()).resolves.toBeUndefined();
    });
  });

  describe('processAllPlayersSeasonDevelopment', () => {
    it('returns an empty summary when no player has stats for the season', async () => {
      insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment('s1');

      expect(summary.seasonId).toBe('s1');
      expect(summary.playersProcessed).toBe(0);
      expect(summary.results).toEqual([]);
    });

    it('marks a player with zero games played as stagnant and leaves OVR alone', async () => {
      insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      executeRaw(
        `INSERT INTO player_stats (player_id, season_id, games_played) VALUES ('qb1', 's1', 0);`
      );

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment('s1');

      expect(summary.playersProcessed).toBe(1);
      expect(summary.playersStagnant).toBe(1);
      expect(summary.results[0]?.reason).toBe('No games played');
      expect(summary.results[0]?.ovrChange).toBe(0);
      expect((await readPlayer('qb1'))?.overallRating).toBe(75);
    });

    it('improves a high-performing QB and persists the new OVR', async () => {
      insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      executeRaw(`
        INSERT INTO player_stats (
          player_id, season_id, games_played, passing_yards,
          passing_touchdowns, interceptions, completions, attempts
        ) VALUES ('qb1', 's1', 17, 5100, 40, 5, 400, 550);
      `);

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment('s1');

      expect(summary.playersProcessed).toBe(1);
      expect(summary.playersImproved).toBe(1);
      const result = summary.results[0]!;
      expect(result.oldOVR).toBe(75);
      expect(result.ovrChange).toBeGreaterThan(0);
      expect(result.reason).toContain('Improved');
      expect((await readPlayer('qb1'))?.overallRating).toBe(result.newOVR);
    });

    it('reports the player name built from the players join', async () => {
      insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      executeRaw(
        `INSERT INTO player_stats (player_id, season_id, games_played) VALUES ('qb1', 's1', 0);`
      );

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment('s1');

      expect(summary.results[0]?.playerName).toBe('First qb1');
      expect(summary.results[0]?.position).toBe('QB');
    });

    it('halves the development bonus below the 4-game threshold', async () => {
      // Same rate stats as the 17-game QB above, but only 3 games played.
      insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      executeRaw(`
        INSERT INTO player_stats (
          player_id, season_id, games_played, passing_yards,
          passing_touchdowns, interceptions, completions, attempts
        ) VALUES ('qb1', 's1', 3, 900, 8, 1, 70, 100);
      `);

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment('s1');
      const result = summary.results[0]!;

      expect(result.gamesPlayed).toBe(3);
      expect(result.ovrChange).toBeLessThanOrEqual(1);
    });

    it('processes every player that has stats for the season', async () => {
      insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      insertPlayer({ id: 'qb2', age: 26, overallRating: 60 });
      insertPlayer({ id: 'qb3', age: 26, overallRating: 60 });
      executeRaw(
        `INSERT INTO player_stats (player_id, season_id, games_played) VALUES ('qb1', 's1', 0);`
      );
      executeRaw(
        `INSERT INTO player_stats (player_id, season_id, games_played) VALUES ('qb2', 's1', 0);`
      );
      // qb3 only has stats for a different season and must be excluded.
      executeRaw(
        `INSERT INTO player_stats (player_id, season_id, games_played) VALUES ('qb3', 's2', 0);`
      );

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment('s1');

      expect(summary.playersProcessed).toBe(2);
      expect(summary.results.map((r) => r.playerId).sort()).toEqual(['qb1', 'qb2']);
    });
  });
});
