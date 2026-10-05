import { and, eq } from 'drizzle-orm';
import { afterAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('a score on the last play of a half in a background game', () => {
  afterAll(async () => {
    await backgroundGameSimulation.stopAll();
    vi.useRealTimers();
  });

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
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekOne[0]!.id, 'slow');

    // Reaching into the worker is the only way to put a background game on a given play.
    const facade = (
      backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
    ).getInstance();
    const orchestration = (
      facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
    ).workerOrchestrationService;
    const gameId = weekOne[1]!.id;
    await facade.executeBackgroundPlay(gameId);
    const worker = orchestration.getWorker(gameId)!;
    // Even a 27-yard field goal misses now and then, and the game's seed changes with every
    // database; every roll that can succeed does, so the kick is good.
    vi.spyOn(worker.rng!, 'rollSuccess').mockImplementation((probability) => probability > 0);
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

    await facade.executeBackgroundPlay(gameId);

    expect(worker.quarter).toBe(3);
    expect(worker.homeScore).toBeGreaterThan(0);
    expect(worker.awayScore).toBe(0);
  });
});
