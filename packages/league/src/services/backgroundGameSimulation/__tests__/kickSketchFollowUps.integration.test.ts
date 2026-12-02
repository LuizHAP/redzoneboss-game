import { games, plays, seasons } from '@endzone/database/schema/schema';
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
import { oneGamePerWeek } from '@endzone/league/testing/weekGameTestHelpers';
import { RETURN_TOUCHDOWN } from '@endzone/shared/constants/nfl.constants';
import { and, count, eq, ne } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { positionAt } from '../../../domains/playSketch/sketchKeys';
import { liveKickFollowUpSketch } from '../liveKickFollowUpSketch';

vi.mock('../liveKickFollowUpSketch', async (original) => {
  const real = await original<typeof import('../liveKickFollowUpSketch')>();
  return { liveKickFollowUpSketch: vi.fn(real.liveKickFollowUpSketch) };
});

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekGames: Array<typeof games.$inferSelect>;
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekGames = await oneGamePerWeek(seasonId, 7);
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

async function touchdownFollowUps(
  gameId: string,
  clock: { quarter: number; timeRemaining: number },
  score = { homeScore: 3, awayScore: 0 },
  tried = 'extra_point'
) {
  await facade.executeLivePlay(gameId, 'auto');
  const restore = useLiveRandom(facade, (id, change) => {
    const rng = new RandomGenerator(seedOf(id, change));
    vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
    return rng;
  });
  try {
    for (let attempt = 0; attempt < 20; attempt++) {
      await editLiveSituation(gameId, {
        ...clock,
        possession: 'home',
        down: 1,
        distance: 1,
        yardLine: 99,
        ...score,
        homeByQuarter: [score.homeScore, 0, 0, 0, 0],
        awayByQuarter: [score.awayScore, 0, 0, 0, 0],
      });
      const answer = await facade.executeLivePlay(gameId, 'run');
      if (answer.followUps.some((f) => f.playType === tried)) return answer;
    }
  } finally {
    restore();
  }
  throw new Error('no touchdown');
}

const of = (followUps: FollowUpPlayView[], type: string) =>
  followUps.find((f) => f.playType === type)!;

describe('the kicks a touchdown brings', () => {
  it('draws the try and the kickoff, the kickoff ending on the next snap line', async () => {
    const { followUps, gameState } = await touchdownFollowUps(weekGames[0]!.id, {
      quarter: 2,
      timeRemaining: 600,
    });
    const aTry = of(followUps, 'extra_point');
    const kickoff = of(followUps, 'kickoff');
    expect(aTry.sketch?.formation).toBe('field_goal');
    expect(kickoff.sketch?.formation).toBe('kickoff');
    if (kickoff.result === 'kickoff') {
      expect(positionAt(kickoff.sketch!.ball, kickoff.sketch!.endT).x).toBeCloseTo(
        100 - gameState.yardLine,
        1
      );
    }
    expect(positionAt(aTry.sketch!.ball, aTry.sketch!.air![1]).x).toBe(aTry.path!.segments[0]!.to);
  });

  it('draws the kickoff that opens the next quarter and the second half', async () => {
    for (const [i, quarter] of [1, 2].entries()) {
      const { followUps } = await touchdownFollowUps(weekGames[1 + i]!.id, {
        quarter,
        timeRemaining: 2,
      });
      expect(of(followUps, 'kickoff').sketch?.formation).toBe('kickoff');
    }
  });
});

describe('the opening kickoff', () => {
  it('carries a sketch', async () => {
    const { kickoff } = await backgroundGameSimulation.executeLiveOpeningKickoff(
      weekGames[3]!.id,
      'home'
    );
    expect(kickoff.sketch?.formation).toBe('kickoff');
    expect(kickoff.sketch!.players).toHaveLength(22);
  });
});

describe('the kicks with no sketch or none to draw', () => {
  it('keeps a two-point try without one', async () => {
    const { followUps } = await touchdownFollowUps(
      weekGames[3]!.id,
      { quarter: 4, timeRemaining: 300 },
      { homeScore: 0, awayScore: 8 },
      'two_point_conversion'
    );
    expect(of(followUps, 'two_point_conversion').sketch).toBeNull();
  });

  it('draws the free kick after a safety from the conceding team at its 35', async () => {
    const gameId = weekGames[4]!.id;
    await facade.executeLivePlay(gameId, 'auto');
    for (let seed = 1; seed <= 80; seed += 1) {
      await editLiveSituation(gameId, {
        quarter: 2,
        timeRemaining: 600,
        possession: 'home',
        down: 1,
        distance: 10,
        yardLine: 1,
        homeScore: 0,
        awayScore: 0,
      });
      const restore = useLiveRandom(facade, () => new RandomGenerator(seed));
      const { play, followUps } = await facade.executeLivePlay(gameId, 'run');
      restore();
      if (!play.description.includes('SAFETY')) continue;
      const kickoff = of(followUps, 'kickoff');
      expect(kickoff.team).toBe(play.offense);
      expect(kickoff.sketch?.formation).toBe('kickoff');
      expect(kickoff.sketch!.ball[0]![1]).toBe(35);
      const conceding = (await liveWorkerOf(facade, gameId)).sharedHomeRoster!;
      const kickers = kickoff.sketch!.players.filter((p) => p.side === 'offense');
      expect(kickers.every((p) => conceding.players.some((q) => q.id === p.id))).toBe(true);
      return;
    }
    throw new Error('no safety');
  });

  it('ends an overtime kickoff on the receiving line even where the engine rolled a return touchdown', async () => {
    const gameId = weekGames[5]!.id;
    await db
      .update(games)
      .set({
        status: 'in_progress',
        quarter: 4,
        timeRemaining: '0:20',
        homeScore: 17,
        awayScore: 17,
      })
      .where(eq(games.id, gameId));
    const real = RandomGenerator.prototype.rollSuccess;
    const spy = vi.spyOn(RandomGenerator.prototype, 'rollSuccess');
    spy.mockReturnValue(false);
    for (let i = 0; i < 8; i += 1) {
      const { gameState } = await facade.executeLivePlay(gameId, 'run');
      if (gameState.quarter === 5) break;
    }
    spy.mockImplementation(function (this: RandomGenerator, probability: number) {
      return probability === RETURN_TOUCHDOWN.KICKOFF ? true : real.call(this, probability);
    });
    try {
      for (let seed = 1; seed <= 40; seed += 1) {
        await editLiveSituation(gameId, {
          quarter: 5,
          timeRemaining: 500,
          possession: 'home',
          down: 4,
          distance: 3,
          yardLine: 88,
          homeScore: 17,
          awayScore: 17,
        });
        const restore = useLiveRandom(facade, () => new RandomGenerator(seed));
        const { followUps, gameState } = await facade.executeLivePlay(
          gameId,
          'field_goal',
          'field_goal'
        );
        restore();
        const kickoff = followUps.find((f) => f.playType === 'kickoff');
        if (!kickoff) continue;
        expect(kickoff.result).not.toBe('return_touchdown');
        const sketch = kickoff.sketch!;
        expect(positionAt(sketch.ball, sketch.endT).x).toBeCloseTo(100 - gameState.yardLine, 1);
        expect(positionAt(sketch.ball, sketch.endT).x).toBeGreaterThan(0);
        return;
      }
      throw new Error('no overtime kickoff');
    } finally {
      spy.mockRestore();
    }
  });

  it('lays no sketch out for the week games the server plays on its own', async () => {
    const gameId = weekGames[6]!.id;
    const laidOut = vi.mocked(liveKickFollowUpSketch);
    laidOut.mockClear();

    await backgroundGameSimulation.executeLiveOpeningKickoff(gameId, 'home');

    const [others] = await db
      .select({ n: count() })
      .from(plays)
      .where(and(eq(plays.playType, 'extra_point'), ne(plays.gameId, gameId)));
    expect(others!.n).toBeGreaterThan(0);
    expect(laidOut).toHaveBeenCalledTimes(1);
  });
});
