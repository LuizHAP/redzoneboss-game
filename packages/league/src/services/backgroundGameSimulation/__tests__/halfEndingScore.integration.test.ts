import { games, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

describe('a score on the last play of a half in a background game', () => {
  // The half ended before the play was scored, handing the ball to the 2nd-half receiver,
  // so the points and the extra point went to the other team.
  it('counts for the team that scored it', async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const weekOne = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));

    // Reaching into the worker is the only way to put a background game on a given play.
    const facade = (
      backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
    ).getInstance();
    const game = await weekGameOf(facade, weekOne[1]!.id);
    await game.play();
    const worker = game.worker;
    // Even a 27-yard field goal misses now and then, and the game's seed changes with every
    // database; every roll that can succeed does, so the kick is good.
    const restoreRandom = useLiveRandom(facade, (id, change) => {
      const rng = new RandomGenerator(seedOf(id, change));
      vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0);
      return rng;
    });
    Object.assign(worker, {
      quarter: 2,
      timeRemaining: 3,
      possession: 'home',
      down: 4,
      distance: 10,
      yardLine: 90,
      homeScore: 0,
      awayScore: 0,
      secondHalfReceiver: 'away',
    });

    try {
      await game.play();
    } finally {
      restoreRandom();
    }

    expect(worker.quarter).toBe(3);
    expect(worker.homeScore).toBeGreaterThan(0);
    expect(worker.awayScore).toBe(0);
  });
});
