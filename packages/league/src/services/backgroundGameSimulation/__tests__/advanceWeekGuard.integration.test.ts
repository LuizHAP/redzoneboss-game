/**
 * [GR-WEEK-1] Advancing a week is blocked while any current-week game is still
 * in progress. This pins the rule against a real DB.
 */
import { games, seasons, teams } from '@endzone/database/schema/schema';
import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { getDatabase, initTestDatabase } from '@endzone/league/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { describe, it, expect, beforeAll } from 'vitest';

const IP_GAME = 'advguard-inprogress';
const DONE_GAME = 'advguard-done';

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
    let error: { statusCode?: number; message?: string } | undefined;
    try {
      await advanceSeasonWeek(getDatabase()!, { seasonId });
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

    let conflict = false;
    try {
      await advanceSeasonWeek(getDatabase()!, { seasonId });
    } catch (e) {
      const err = e as { statusCode?: number };
      if (err.statusCode === 409) conflict = true;
    }

    // The guard must NOT block now (other advance side effects are out of scope).
    expect(conflict).toBe(false);
  });
});
