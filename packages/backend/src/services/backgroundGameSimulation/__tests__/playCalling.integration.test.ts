import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { chooseBackgroundPlay } from '../chooseBackgroundPlay';
import type { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { games, seasons } from '@/db/schema/schema';
import { RandomGenerator } from '@/simulation/randomGenerator';
import { initTestDatabase } from '@/tests/testDatabase';

const THIRD_AND_FIFTEEN: Partial<BackgroundGameWorker> = {
  quarter: 2,
  timeRemaining: 600,
  possession: 'home',
  down: 3,
  distance: 15,
  yardLine: 30,
  homeScore: 0,
  awayScore: 0,
};

let weekOne: string[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekOne = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  ).map((game) => game.id);
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekOne[0]!, 'slow');
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
  vi.useRealTimers();
});

// Puts the worker on a 3rd-and-15 with a seeded generator, and returns the play the play
// caller picks there for that seed.
function onThirdAndFifteen(worker: BackgroundGameWorker) {
  Object.assign(worker, THIRD_AND_FIFTEEN, { rng: new RandomGenerator(42) });
  const expected = chooseBackgroundPlay({ ...worker, rng: new RandomGenerator(42) });
  const resolvePlay = vi.spyOn(worker.sharedPlayGen!, 'resolvePlay');
  return { expected, resolvePlay };
}

describe('the play called in background and live games', () => {
  // The worker kept only the play type and drew the pass depth at random, whatever the down.
  it('is the play caller own call, depth included, in a background game', async () => {
    const orchestration = (
      facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
    ).workerOrchestrationService;
    await facade.executeBackgroundPlay(weekOne[1]!);
    const worker = orchestration.getWorker(weekOne[1]!)!;
    const { expected, resolvePlay } = onThirdAndFifteen(worker);

    await facade.executeBackgroundPlay(weekOne[1]!);

    expect(resolvePlay.mock.calls[0]![0]).toEqual(expected);
  });

  // The live game flipped a coin between a run and a pass on every snap, 3rd-and-15 included.
  it('is called by the server when a live game asks for it', async () => {
    const gameId = weekOne[0]!;
    await facade.executeLivePlay(gameId, 'run');
    const live = (facade as unknown as { liveGameService: LiveGameService }).liveGameService;
    const worker = live.getState(gameId)!.worker;
    const { expected, resolvePlay } = onThirdAndFifteen(worker);

    await facade.executeLivePlay(gameId, 'auto');

    expect(resolvePlay.mock.calls[0]![0]).toEqual(expected);
  });
});
