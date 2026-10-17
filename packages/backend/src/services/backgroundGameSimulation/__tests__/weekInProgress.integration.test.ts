import { games, seasons } from '@endzone/database/schema/schema';
import { and, eq, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getCurrentSeason } from '@/controllers/scheduleController/scheduleController';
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

describe('a week whose other games are still being played', () => {
  let db: Db;
  let seasonId: string;

  beforeEach(async () => {
    db = await initTestDatabase();
    seasonId = await currentSeasonId(db);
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
});
