/**
 * PlayerDevelopmentService database tests
 *
 * Covers the two methods that talk to the database directly:
 *  - processAllPlayersSeasonDevelopment (player_stats INNER JOIN players)
 *  - applyAgingEffects (bulk age/experience bump + age-based OVR decline)
 */
import {
  players,
  playerStats,
  seasons,
  type NewPlayer,
  type NewPlayerStats,
} from '@endzone/database/schema/schema';
import { playerDevelopmentService } from '@endzone/league/services/playerDevelopment/playerDevelopment';
import { eq } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { getDatabase, closeDatabase, requireDatabase } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

interface PlayerSeed {
  id: string;
  position?: NewPlayer['position'];
  age: number;
  experience?: number;
  overallRating: number;
}

async function insertPlayer({
  id,
  position = 'QB',
  age,
  experience = 5,
  overallRating,
}: PlayerSeed): Promise<void> {
  await getDatabase()!.insert(players).values({
    id,
    firstName: 'First',
    lastName: id,
    position,
    number: 12,
    age,
    height: 74,
    weight: 220,
    college: 'State',
    experience,
    overallRating,
    salary: 1000000,
    contractYears: 3,
  });
}

async function insertStats(stats: NewPlayerStats): Promise<void> {
  await getDatabase()!.insert(playerStats).values(stats);
}

async function readPlayer(id: string) {
  const db = getDatabase()!;
  const rows = await db.select().from(players).where(eq(players.id, id));
  return rows[0];
}

describe('PlayerDevelopmentService (database)', () => {
  beforeEach(async () => {
    await initTestDatabase({ seed: false });
    await getDatabase()!
      .insert(seasons)
      .values([
        { id: 's1', year: 2025, name: '2025 Season' },
        { id: 's2', year: 2026, name: '2026 Season' },
      ]);
  });

  afterEach(async () => {
    await closeDatabase();
  });

  describe('applyAgingEffects', () => {
    it('increments age and experience for every player', async () => {
      await insertPlayer({ id: 'young', age: 24, experience: 2, overallRating: 70 });

      await playerDevelopmentService.applyAgingEffects(requireDatabase());

      const p = await readPlayer('young');
      expect(p?.age).toBe(25);
      expect(p?.experience).toBe(3);
    });

    it('leaves the OVR of an under-30 player untouched', async () => {
      await insertPlayer({ id: 'young', age: 24, overallRating: 70 });

      await playerDevelopmentService.applyAgingEffects(requireDatabase());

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
        await insertPlayer({ id, age: startAge, overallRating: 80 });

        await playerDevelopmentService.applyAgingEffects(requireDatabase());

        const p = await readPlayer(id);
        expect(p?.age).toBe(expectedAge);
        expect(p?.overallRating).toBe(80 - decline);
      }
    );

    it('floors a declining OVR at 40', async () => {
      await insertPlayer({ id: 'ancient', age: 39, overallRating: 41 });

      await playerDevelopmentService.applyAgingEffects(requireDatabase());

      expect((await readPlayer('ancient'))?.overallRating).toBe(40);
    });

    it('ages every player in a mixed roster in one pass', async () => {
      await insertPlayer({ id: 'a', age: 24, overallRating: 70 });
      await insertPlayer({ id: 'b', age: 32, overallRating: 80 });
      await insertPlayer({ id: 'c', age: 34, overallRating: 90 });

      await playerDevelopmentService.applyAgingEffects(requireDatabase());

      expect((await readPlayer('a'))?.overallRating).toBe(70);
      expect((await readPlayer('b'))?.overallRating).toBe(78);
      expect((await readPlayer('c'))?.overallRating).toBe(87);
    });

    it('is a no-op on an empty roster', async () => {
      await expect(
        playerDevelopmentService.applyAgingEffects(requireDatabase())
      ).resolves.toBeUndefined();
    });
  });

  describe('processAllPlayersSeasonDevelopment', () => {
    it('returns an empty summary when no player has stats for the season', async () => {
      await insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        's1'
      );

      expect(summary.seasonId).toBe('s1');
      expect(summary.playersProcessed).toBe(0);
      expect(summary.results).toEqual([]);
    });

    it('marks a player with zero games played as stagnant and leaves OVR alone', async () => {
      await insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      await insertStats({ playerId: 'qb1', seasonId: 's1', gamesPlayed: 0 });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        's1'
      );

      expect(summary.playersProcessed).toBe(1);
      expect(summary.playersStagnant).toBe(1);
      expect(summary.results[0]?.reason).toBe('No games played');
      expect(summary.results[0]?.ovrChange).toBe(0);
      expect((await readPlayer('qb1'))?.overallRating).toBe(75);
    });

    it('improves a high-performing QB and persists the new OVR', async () => {
      await insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      await insertStats({
        playerId: 'qb1',
        seasonId: 's1',
        gamesPlayed: 17,
        passingYards: 5100,
        passingTouchdowns: 40,
        interceptions: 5,
        completions: 400,
        attempts: 550,
      });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        's1'
      );

      expect(summary.playersProcessed).toBe(1);
      expect(summary.playersImproved).toBe(1);
      const result = summary.results[0]!;
      expect(result.oldOVR).toBe(75);
      expect(result.ovrChange).toBeGreaterThan(0);
      expect(result.reason).toContain('Improved');
      expect((await readPlayer('qb1'))?.overallRating).toBe(result.newOVR);
    });

    it('reports the player name built from the players join', async () => {
      await insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      await insertStats({ playerId: 'qb1', seasonId: 's1', gamesPlayed: 0 });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        's1'
      );

      expect(summary.results[0]?.playerName).toBe('First qb1');
      expect(summary.results[0]?.position).toBe('QB');
    });

    it('halves the development bonus below the 4-game threshold', async () => {
      // Same rate stats as the 17-game QB above, but only 3 games played.
      await insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      await insertStats({
        playerId: 'qb1',
        seasonId: 's1',
        gamesPlayed: 3,
        passingYards: 900,
        passingTouchdowns: 8,
        interceptions: 1,
        completions: 70,
        attempts: 100,
      });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        's1'
      );
      const result = summary.results[0]!;

      expect(result.gamesPlayed).toBe(3);
      expect(result.ovrChange).toBeLessThanOrEqual(1);
    });

    it('processes every player that has stats for the season', async () => {
      await insertPlayer({ id: 'qb1', age: 26, overallRating: 75 });
      await insertPlayer({ id: 'qb2', age: 26, overallRating: 60 });
      await insertPlayer({ id: 'qb3', age: 26, overallRating: 60 });
      await insertStats({ playerId: 'qb1', seasonId: 's1', gamesPlayed: 0 });
      await insertStats({ playerId: 'qb2', seasonId: 's1', gamesPlayed: 0 });
      // qb3 only has stats for a different season and must be excluded.
      await insertStats({ playerId: 'qb3', seasonId: 's2', gamesPlayed: 0 });

      const summary = await playerDevelopmentService.processAllPlayersSeasonDevelopment(
        requireDatabase(),
        's1'
      );

      expect(summary.playersProcessed).toBe(2);
      expect(summary.results.map((r) => r.playerId).sort()).toEqual(['qb1', 'qb2']);
    });
  });
});
