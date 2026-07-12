/**
 * Verifies the Drizzle-backed stores actually execute the intended SQL against
 * a real (in-memory) database: game completion, incremental team-record math,
 * season reset, and completed-game listing.
 */
import { and, eq } from 'drizzle-orm';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { createGameCompletionStore, createSeasonRecordStore } from './drizzleSeasonStores';

import { getDatabase, initDatabase, executeRaw, closeDatabase } from '@/db/connection';
import { games, teamStats } from '@/db/schema/schema';

function createSchema(): void {
  executeRaw(`
    CREATE TABLE games (
      id TEXT PRIMARY KEY,
      home_team_id TEXT NOT NULL,
      away_team_id TEXT NOT NULL,
      stadium_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      week INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      home_score INTEGER NOT NULL DEFAULT 0,
      away_score INTEGER NOT NULL DEFAULT 0,
      quarter INTEGER NOT NULL DEFAULT 0,
      time_remaining TEXT DEFAULT '15:00',
      possession TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE team_stats (
      team_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      ties INTEGER NOT NULL DEFAULT 0,
      points_for INTEGER NOT NULL DEFAULT 0,
      points_against INTEGER NOT NULL DEFAULT 0,
      division_rank INTEGER,
      conference_rank INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (team_id, season_id)
    );
  `);
}

const SEASON = 'season-1';

type GameStatus = 'scheduled' | 'in_progress' | 'completed' | 'postponed';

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
  beforeEach(() => {
    closeDatabase();
    initDatabase({ inMemory: true });
    createSchema();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('game completion store', () => {
    it('reads status and returns null for a missing game', async () => {
      const store = createGameCompletionStore(getDatabase()!);
      await seedGame('g1', 'in_progress');
      expect(await store.getStatus('g1')).toEqual({ status: 'in_progress' });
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
          { homeTeamId: 'home', awayTeamId: 'away', homeScore: 21, awayScore: 14 },
          { homeTeamId: 'home', awayTeamId: 'away', homeScore: 10, awayScore: 10 },
        ])
      );
    });
  });
});
