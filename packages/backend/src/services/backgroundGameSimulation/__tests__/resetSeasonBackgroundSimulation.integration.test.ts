import { decidedPlays, games, liveGames, seasons } from '@endzone/database/schema/schema';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { resetSeason } from '@/controllers/scheduleController/scheduleController';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

describe('resetSeason while the week is being played', () => {
  let db: Db;
  let seasonId: string;

  beforeAll(async () => {
    db = await initTestDatabase();
    seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!
      .id;
  });

  it('goes with the decided games and the saved situation of the games it deletes', async () => {
    const userGame = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
        .limit(1)
    )[0]!;
    await backgroundGameSimulation.executeLiveOpeningKickoff(userGame.id, 'home', 0);
    expect((await db.select().from(decidedPlays)).length).toBeGreaterThan(0);

    await resetSeason(
      { body: { seasonId } } as unknown as Parameters<typeof resetSeason>[0],
      { json: () => undefined } as unknown as Parameters<typeof resetSeason>[1]
    );

    expect(await db.select().from(decidedPlays)).toEqual([]);
    expect(await db.select().from(liveGames)).toEqual([]);
  });
});
