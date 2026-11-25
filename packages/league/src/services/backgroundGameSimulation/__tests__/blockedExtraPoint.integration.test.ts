import {
  games,
  liveGames,
  plays,
  seasons,
  simulationCalibration,
} from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import type { FollowUpPlayView } from '@endzone/league/services/backgroundGameSimulation/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import {
  editLiveSituation,
  liveWorkerOf,
  useLiveRandom,
} from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let gameIds: string[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameIds = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  ).map((game) => game.id);
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
  await db
    .update(simulationCalibration)
    .set({ values: { BLOCK_RATE: 1 } })
    .where(eq(simulationCalibration.groupKey, 'EXTRA_POINT'));
});

// A live touchdown whose try is forced to miss: the home team runs it in from the 1.
async function touchdownAndTry(gameId: string): Promise<FollowUpPlayView[]> {
  const restoreRandom = useLiveRandom(facade, (id, change) => {
    const rng = new RandomGenerator(seedOf(id, change));
    vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
    return rng;
  });
  const target = facade as unknown as { executeExtraPoint: (...args: unknown[]) => Promise<void> };
  const original = target.executeExtraPoint.bind(facade);
  let kicking: RandomGenerator | undefined;
  const spy = vi.spyOn(target, 'executeExtraPoint').mockImplementation((worker, ...rest) => {
    kicking = (worker as { rng: RandomGenerator }).rng;
    vi.spyOn(kicking, 'next').mockReturnValue(0.99);
    return original(worker, ...rest);
  });
  try {
    for (let attempt = 0; attempt < 20; attempt++) {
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
      if (followUps.some((followUp) => followUp.playType === 'extra_point')) return followUps;
    }
    throw new Error('the run never scored');
  } finally {
    spy.mockRestore();
    restoreRandom();
  }
}

describe('a blocked extra point in a live game', () => {
  it('scores nothing, is saved and sent as blocked, and ends the try as a miss', async () => {
    const gameId = gameIds[0]!;
    await facade.executeLiveOpeningKickoff(gameId, 'home');

    const followUps = await touchdownAndTry(gameId);

    const extraPoint = followUps.find((followUp) => followUp.playType === 'extra_point')!;
    expect(extraPoint).toMatchObject({
      result: 'extra_point_blocked',
      points: 0,
      team: 'home',
      path: { segments: [{ kind: 'kick', from: 78, to: 85, blocked: true }] },
    });
    expect(extraPoint.description).toMatch(/ extra point is BLOCKED$/);
    expect(extraPoint.scoringTeam).toBeUndefined();
    expect(followUps.at(-1)).toMatchObject({ playType: 'kickoff', team: 'home' });

    const saved = (
      await db.select().from(plays).where(eq(plays.gameId, gameId)).orderBy(plays.sequence)
    ).filter((row) => row.playType === 'extra_point');
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      result: 'extra_point_blocked',
      description: extraPoint.description,
      isScoring: false,
    });
    const [game] = await db.select().from(games).where(eq(games.id, gameId));
    expect(game).toMatchObject({ homeScore: 6, awayScore: 0 });
  });

  it('plays a game saved with a calibration that lacks the group, with the default', async () => {
    const gameId = gameIds[1]!;
    await facade.executeLiveOpeningKickoff(gameId, 'home');
    const [row] = await db.select().from(liveGames).where(eq(liveGames.gameId, gameId));
    const rosters = row!.rosters as { calibration: Record<string, unknown> };
    const { EXTRA_POINT: _lacking, ...older } = rosters.calibration;
    await db
      .update(liveGames)
      .set({ rosters: { ...rosters, calibration: older } })
      .where(eq(liveGames.gameId, gameId));

    expect((await liveWorkerOf(facade, gameId)).calibration?.EXTRA_POINT).toEqual(
      DEFAULT_CALIBRATION.EXTRA_POINT
    );
    const followUps = await touchdownAndTry(gameId);

    expect(followUps.find((followUp) => followUp.playType === 'extra_point')).toMatchObject({
      result: expect.stringMatching(/^extra_point_(blocked|missed)$/) as unknown,
    });
  });
});
