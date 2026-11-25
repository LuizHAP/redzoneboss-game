import { games, plays, seasons, simulationCalibration } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock(
  '@endzone/league/services/backgroundGameSimulation/playExecution/sharedEnginePlay',
  async (importActual) => ({
    ...(await importActual<
      typeof import('@endzone/league/services/backgroundGameSimulation/playExecution/sharedEnginePlay')
    >()),
    resolveExtraPointViaSharedEngine: () => null,
  })
);

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let gameId: string;
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  )[0]!.id;
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
  await db
    .update(simulationCalibration)
    .set({ values: { BLOCK_RATE: 1 } })
    .where(eq(simulationCalibration.groupKey, 'EXTRA_POINT'));
});

describe('a blocked extra point when the rosters are not wired', () => {
  it('is blocked by the league rate fallback, saved and sent as blocked with no points', async () => {
    await facade.executeLiveOpeningKickoff(gameId, 'home');
    const restoreRandom = useLiveRandom(facade, (id, change) => {
      const rng = new RandomGenerator(seedOf(id, change));
      vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
      return rng;
    });
    const target = facade as unknown as {
      executeExtraPoint: (...args: unknown[]) => Promise<void>;
    };
    const original = target.executeExtraPoint.bind(facade);
    const spy = vi.spyOn(target, 'executeExtraPoint').mockImplementation((worker, ...rest) => {
      vi.spyOn((worker as { rng: RandomGenerator }).rng, 'next').mockReturnValue(0.99);
      return original(worker, ...rest);
    });

    let extraPoint;
    try {
      for (let attempt = 0; attempt < 20 && !extraPoint; attempt++) {
        await editLiveSituation(gameId, {
          quarter: 1,
          timeRemaining: 800,
          possession: 'home',
          down: 1,
          distance: 1,
          yardLine: 99,
          homeScore: 0,
          awayScore: 0,
        });
        const { followUps } = await facade.executeLivePlay(gameId, 'run');
        extraPoint = followUps.find((followUp) => followUp.playType === 'extra_point');
      }
    } finally {
      spy.mockRestore();
      restoreRandom();
    }

    expect(extraPoint).toMatchObject({
      result: 'extra_point_blocked',
      points: 0,
      path: { segments: [{ kind: 'kick', from: 78, to: 85, blocked: true }] },
    });
    expect(extraPoint!.description).toMatch(/ extra point is BLOCKED$/);
    const saved = (await db.select().from(plays).where(eq(plays.gameId, gameId))).filter(
      (row) => row.playType === 'extra_point'
    );
    expect(saved[0]).toMatchObject({ result: 'extra_point_blocked', isScoring: false });
  });
});
