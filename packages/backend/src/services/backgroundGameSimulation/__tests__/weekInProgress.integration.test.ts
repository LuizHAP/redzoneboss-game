import { and, eq, ne } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { getCurrentSeason } from '@/controllers/scheduleController/scheduleController';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

async function currentSeasonId(db: Db): Promise<string> {
  return (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!.id;
}

function weekGames(db: Db, seasonId: string, week: number) {
  return db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
}

describe('a week whose background games are still being played', () => {
  let db: Db;
  let seasonId: string;

  beforeEach(async () => {
    db = await initTestDatabase();
    seasonId = await currentSeasonId(db);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // The post-game flow simulates "the current week": reporting week 2 here made it
  // auto-simulate the user's next game.
  it('is still reported as the current week', async () => {
    const [userGame] = await weekGames(db, seasonId, 1);
    await db.update(games).set({ status: 'completed' }).where(eq(games.id, userGame!.id));
    await db
      .update(games)
      .set({ status: 'in_progress' })
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1), ne(games.id, userGame!.id)));
    let body: { data: { currentWeek: number } } | undefined;

    await getCurrentSeason(
      {} as Parameters<typeof getCurrentSeason>[0],
      {
        json: (b: typeof body) => {
          body = b;
        },
      } as unknown as Parameters<typeof getCurrentSeason>[1]
    );

    expect(body?.data.currentWeek).toBe(1);
  });

  it('finishes every background game when the week is accelerated', async () => {
    const [userGame] = await weekGames(db, seasonId, 1);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, userGame!.id, 'slow');

    try {
      await backgroundGameSimulation.accelerateWeekSimulation(1, seasonId);
    } finally {
      await backgroundGameSimulation.stopAll();
    }

    const backgroundGames = (await weekGames(db, seasonId, 1)).filter((g) => g.id !== userGame!.id);
    expect(backgroundGames).toHaveLength(15);
    expect(backgroundGames.every((g) => g.status === 'completed')).toBe(true);
  });

  // Background games only live in memory: a server restart leaves them in progress with
  // nothing to finish them, and advance-week refuses the week until they do.
  it('replays the background games a server restart left in progress', async () => {
    const [userGame] = await weekGames(db, seasonId, 1);
    await db.update(games).set({ status: 'completed' }).where(eq(games.id, userGame!.id));
    await db
      .update(games)
      .set({ status: 'in_progress', homeScore: 7, quarter: 2 })
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1), ne(games.id, userGame!.id)));

    await backgroundGameSimulation.accelerateWeekSimulation(1, seasonId);

    const backgroundGames = (await weekGames(db, seasonId, 1)).filter((g) => g.id !== userGame!.id);
    expect(backgroundGames.every((g) => g.status === 'completed')).toBe(true);
  });
});
