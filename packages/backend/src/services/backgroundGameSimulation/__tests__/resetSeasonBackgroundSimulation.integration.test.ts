import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { resetSeason } from '@/controllers/scheduleController/scheduleController';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

describe('resetSeason while the week is simulating in the background', () => {
  let db: Db;
  let seasonId: string;

  beforeAll(async () => {
    db = await initTestDatabase();
    seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!
      .id;
  });

  afterAll(async () => {
    await backgroundGameSimulation.stopAll();
    vi.useRealTimers();
  });

  // A background play for a game the reset deleted fails its foreign key inside a timer,
  // and that unhandled rejection takes the whole backend down.
  it('stops the background games before deleting them', async () => {
    const userGame = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
        .limit(1)
    )[0]!;
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, userGame.id, 'slow');
    expect(await backgroundGameSimulation.getSimulationStatus(1)).toHaveLength(15);

    await resetSeason(
      { body: { seasonId } } as unknown as Parameters<typeof resetSeason>[0],
      { json: () => undefined } as unknown as Parameters<typeof resetSeason>[1]
    );

    expect(await backgroundGameSimulation.getSimulationStatus(1)).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
