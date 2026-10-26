/**
 * Verifies the Drizzle-backed stores actually execute the intended SQL against
 * a real (in-memory) database: game completion, incremental team-record math,
 * season reset, and completed-game listing.
 */
import { games, seasons, stadiums, teams, teamStats } from '@endzone/database/schema/schema';
import {
  createGameCompletionStore,
  createSeasonRecordStore,
} from '@endzone/league/domains/season/recordGameResult/drizzleSeasonStores';
import { and, eq } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { getDatabase, closeDatabase } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const SEASON = 'season-1';

type GameStatus = 'scheduled' | 'in_progress' | 'completed' | 'postponed';

async function seedLeague(): Promise<void> {
  const db = getDatabase()!;
  await db.insert(stadiums).values({
    id: 'stadium-1',
    name: 'Stadium 1',
    city: 'City',
    state: 'ST',
    capacity: 60000,
    surfaceType: 'grass',
    roofType: 'open',
  });
  const team = (id: string, abbreviation: string) => ({
    id,
    name: id,
    city: 'City',
    abbreviation,
    conference: 'AFC' as const,
    division: 'North' as const,
    primaryColor: '#000000',
    secondaryColor: '#FFFFFF',
    stadiumId: 'stadium-1',
  });
  await db.insert(teams).values([team('home', 'HOM'), team('away', 'AWY')]);
  await db.insert(seasons).values({ id: SEASON, year: 2026, name: '2026 Season' });
}

async function seedGame(gameId: string, status: GameStatus, home = 0, away = 0): Promise<void> {
  const db = getDatabase()!;
  await db.insert(games).values({
    id: gameId,
    homeTeamId: 'home',
    awayTeamId: 'away',
    stadiumId: 'stadium-1',
    seasonId: SEASON,
    scheduledDate: '2026-09-13',
    week: 1,
    status,
    homeScore: home,
    awayScore: away,
  });
}

describe('drizzleSeasonStores', () => {
  beforeEach(async () => {
    await initTestDatabase({ seed: false });
    await seedLeague();
  });

  afterEach(async () => {
    await closeDatabase();
  });

  describe('game completion store', () => {
    it('reads status and returns null for a missing game', async () => {
      const store = createGameCompletionStore(getDatabase()!);
      await seedGame('g1', 'in_progress');
      expect(await store.getStatus('g1')).toEqual({ status: 'in_progress', playoffRound: null });
      expect(await store.getStatus('nope')).toBeNull();
    });

    it('marks a game completed with score and extra fields', async () => {
      const db = getDatabase()!;
      const store = createGameCompletionStore(db);
      await seedGame('g1', 'in_progress');

      await store.markCompleted(
        'g1',
        { home: 24, away: 21 },
        { quarter: 4, timeRemaining: '0:00' }
      );

      const row = (await db.select().from(games).where(eq(games.id, 'g1')))[0]!;
      expect(row.status).toBe('completed');
      expect(row.homeScore).toBe(24);
      expect(row.awayScore).toBe(21);
      expect(row.quarter).toBe(4);
      expect(row.timeRemaining).toBe('0:00');
    });
  });

  describe('season record store', () => {
    async function readRecord(teamId: string) {
      const db = getDatabase()!;
      return (
        await db
          .select()
          .from(teamStats)
          .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, SEASON)))
      )[0];
    }

    it('creates the row on first delta, then increments on the next', async () => {
      const store = createSeasonRecordStore(getDatabase()!);

      await store.applyTeamRecordDelta(SEASON, {
        teamId: 'home',
        wins: 1,
        losses: 0,
        ties: 0,
        pointsFor: 24,
        pointsAgainst: 21,
      });
      expect(await readRecord('home')).toMatchObject({ wins: 1, pointsFor: 24, pointsAgainst: 21 });

      await store.applyTeamRecordDelta(SEASON, {
        teamId: 'home',
        wins: 0,
        losses: 1,
        ties: 0,
        pointsFor: 10,
        pointsAgainst: 30,
      });
      expect(await readRecord('home')).toMatchObject({
        wins: 1,
        losses: 1,
        pointsFor: 34,
        pointsAgainst: 51,
      });
    });

    it('resets every team in the season to zero', async () => {
      const store = createSeasonRecordStore(getDatabase()!);
      await store.applyTeamRecordDelta(SEASON, {
        teamId: 'home',
        wins: 2,
        losses: 0,
        ties: 0,
        pointsFor: 50,
        pointsAgainst: 20,
      });

      await store.resetSeason(SEASON);

      expect(await readRecord('home')).toMatchObject({
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
      });
    });

    it('lists only completed games with their scores', async () => {
      const store = createSeasonRecordStore(getDatabase()!);
      await seedGame('g1', 'completed', 21, 14);
      await seedGame('g2', 'in_progress', 7, 3);
      await seedGame('g3', 'completed', 10, 10);

      const completed = await store.listCompletedGames(SEASON);
      expect(completed).toHaveLength(2);
      expect(completed).toEqual(
        expect.arrayContaining([
          {
            homeTeamId: 'home',
            awayTeamId: 'away',
            homeScore: 21,
            awayScore: 14,
            playoffRound: null,
          },
          {
            homeTeamId: 'home',
            awayTeamId: 'away',
            homeScore: 10,
            awayScore: 10,
            playoffRound: null,
          },
        ])
      );
    });
  });
});
