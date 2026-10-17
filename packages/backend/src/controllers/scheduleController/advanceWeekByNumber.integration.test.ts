import { gameSettings, games, seasons, teams } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

import type { Database } from '@/db/connection';
import { errorHandler } from '@/middleware/errorHandler';
import { scheduleRouter } from '@/routes/schedule';
import { initTestDatabase } from '@/tests/testDatabase';

const SEASON_ID = 'advance-by-week-season';

const app = express();
app.use(express.json());
app.use('/api/schedule', scheduleRouter);
app.use(errorHandler);

type Status = 'scheduled' | 'in_progress' | 'completed' | 'postponed';

describe('POST /api/schedule/advance-week with a week', () => {
  let db: Database;
  let teamIds: string[];
  let stadiumId: string;

  async function setGames(fixtures: Array<{ week: number; status: Status }>) {
    await db.delete(games).where(eq(games.seasonId, SEASON_ID));
    if (fixtures.length === 0) return;
    await db.insert(games).values(
      fixtures.map((f, i) => ({
        id: `advance-game-${i}`,
        seasonId: SEASON_ID,
        week: f.week,
        homeTeamId: teamIds[(2 * i) % teamIds.length]!,
        awayTeamId: teamIds[(2 * i + 1) % teamIds.length]!,
        stadiumId,
        scheduledDate: '2026-10-18',
        status: f.status,
        homeScore: f.status === 'completed' ? 24 : 0,
        awayScore: f.status === 'completed' ? 17 : 0,
        quarter: f.status === 'completed' ? 4 : 0,
      }))
    );
  }

  async function setStoredWeek(week: number) {
    await db.update(seasons).set({ currentWeek: week }).where(eq(seasons.id, SEASON_ID));
  }

  async function storedWeek() {
    const rows = await db.select().from(seasons).where(eq(seasons.id, SEASON_ID));
    return rows[0]!.currentWeek;
  }

  const advance = (body: Record<string, unknown>) =>
    request(app).post('/api/schedule/advance-week').send(body);

  beforeAll(async () => {
    db = await initTestDatabase({ seed: false, referenceData: true });
    const teamRows = await db.select().from(teams).limit(8);
    teamIds = teamRows.map((t) => t.id);
    stadiumId = teamRows[0]!.stadiumId;
    await db.insert(seasons).values({
      id: SEASON_ID,
      year: 2026,
      name: '2026 NFL Season',
      status: 'regular',
      currentWeek: 1,
      totalWeeks: 18,
    });
    await db
      .insert(gameSettings)
      .values({ id: 'default', currentSeasonId: SEASON_ID })
      .onConflictDoUpdate({ target: gameSettings.id, set: { currentSeasonId: SEASON_ID } });
  }, 60_000);

  beforeEach(async () => {
    await setStoredWeek(1);
  });

  it.each(['3', 0, -1, 1.5, null])('refuses week %j with 400 and changes nothing', async (week) => {
    await setGames([{ week: 3, status: 'completed' }]);

    const response = await advance({ week });

    expect(response.status).toBe(400);
    expect(await storedWeek()).toBe(1);
  });

  it.each(['scheduled', 'in_progress', 'postponed'] as const)(
    'refuses a week with a %s game with 409 and keeps the stored week',
    async (status) => {
      await setGames([
        { week: 3, status: 'completed' },
        { week: 3, status },
      ]);

      const response = await advance({ week: 3 });

      expect(response.status).toBe(409);
      expect(response.body.error.message).toMatch(/week 3/);
      expect(response.body.error.message).toMatch(/\b1 game/);
      expect(await storedWeek()).toBe(1);
    }
  );

  it('closes the week given, even when the stored week is stale', async () => {
    await setGames([
      { week: 3, status: 'completed' },
      { week: 3, status: 'completed' },
      { week: 4, status: 'scheduled' },
    ]);

    const response = await advance({ week: 3 });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ previousWeek: 3, currentWeek: 4 });
    expect(await storedWeek()).toBe(4);
  });

  it('does not advance twice when the same week is sent again', async () => {
    await setGames([
      { week: 3, status: 'completed' },
      { week: 4, status: 'scheduled' },
    ]);

    const first = await advance({ week: 3 });
    const second = await advance({ week: 3 });

    expect([first.status, second.status]).toEqual([200, 200]);
    expect(second.body.data).toMatchObject({ previousWeek: 3, currentWeek: 4 });
    expect(await storedWeek()).toBe(4);
  });

  it('advances a week with no games', async () => {
    await setGames([{ week: 16, status: 'completed' }]);

    const response = await advance({ week: 17 });

    expect(response.status).toBe(200);
    expect(await storedWeek()).toBe(18);
  });
});
