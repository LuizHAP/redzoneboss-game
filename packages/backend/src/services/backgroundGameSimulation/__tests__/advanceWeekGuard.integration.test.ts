/**
 * [GR-WEEK-1] Advancing a week is blocked while any current-week game is still
 * in progress. This pins the rule at the controller level against a real DB.
 *
 * Run with: npm run test --workspace=@endzone/backend -- advanceWeekGuard
 */
import { games, seasons, teams } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { describe, it, expect, beforeAll } from 'vitest';

import { advanceWeek } from '@/controllers/scheduleController/scheduleController';
import { getDatabase } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const IP_GAME = 'advguard-inprogress';
const DONE_GAME = 'advguard-done';

/** Minimal Express res double capturing the JSON body / status. */
function mockRes() {
  const res: {
    statusCode: number;
    body: unknown;
    status: (n: number) => typeof res;
    json: (b: unknown) => typeof res;
  } = {
    statusCode: 200,
    body: undefined,
    status(n: number) {
      this.statusCode = n;
      return this;
    },
    json(b: unknown) {
      this.body = b;
      return this;
    },
  };
  return res;
}

describe('[GR-WEEK-1] advanceWeek guard', () => {
  let seasonId: string;

  beforeAll(async () => {
    const db = await initTestDatabase();
    const season = (await db.select().from(seasons).limit(1))[0]!;
    const teamRows = await db.select().from(teams).limit(2);
    seasonId = season.id;

    // Put the season on week 1.
    await db.update(seasons).set({ currentWeek: 1 }).where(eq(seasons.id, seasonId));

    const base = {
      homeTeamId: teamRows[0]!.id,
      awayTeamId: teamRows[1]!.id,
      stadiumId: teamRows[0]!.stadiumId!,
      seasonId,
      scheduledDate: new Date().toISOString(),
      week: 1,
      homeScore: 21,
      awayScore: 17,
      quarter: 2,
      timeRemaining: '07:00',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await db.insert(games).values({ ...base, id: IP_GAME, status: 'in_progress' });
    await db.insert(games).values({
      ...base,
      id: DONE_GAME,
      status: 'completed',
      quarter: 4,
      timeRemaining: '00:00',
    });
  });

  it('rejects with 409 while a week-1 game is in progress', async () => {
    const req = { body: { seasonId } } as unknown as Parameters<typeof advanceWeek>[0];
    const res = mockRes();

    let error: { statusCode?: number; message?: string } | undefined;
    try {
      await advanceWeek(req, res as unknown as Parameters<typeof advanceWeek>[1]);
    } catch (e) {
      error = e as { statusCode?: number; message?: string };
    }

    expect(error, 'advanceWeek should have thrown').toBeDefined();
    expect(error!.statusCode).toBe(409);
    expect(error!.message).toMatch(/in progress/i);
  });

  it('allows advancing once no game is in progress', async () => {
    const db = getDatabase()!;
    // Finish the last in-progress game.
    await db
      .update(games)
      .set({ status: 'completed', quarter: 4, timeRemaining: '00:00' })
      .where(eq(games.id, IP_GAME));

    const req = { body: { seasonId } } as unknown as Parameters<typeof advanceWeek>[0];
    const res = mockRes();

    let conflict = false;
    try {
      await advanceWeek(req, res as unknown as Parameters<typeof advanceWeek>[1]);
    } catch (e) {
      const err = e as { statusCode?: number };
      if (err.statusCode === 409) conflict = true;
    }

    // The guard must NOT block now (other advance side effects are out of scope).
    expect(conflict).toBe(false);
  });
});
