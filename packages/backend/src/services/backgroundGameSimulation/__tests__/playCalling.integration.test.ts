import { and, desc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { chooseBackgroundPlay } from '../chooseBackgroundPlay';
import type { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { games, plays, seasons } from '@/db/schema/schema';
import { RandomGenerator } from '@/simulation/randomGenerator';
import { initTestDatabase } from '@/tests/testDatabase';

// Leading by a touchdown with 35 seconds to play: instant games kneel it out.
const LATE_LEAD: Partial<BackgroundGameWorker> = {
  quarter: 4,
  timeRemaining: 35,
  possession: 'home',
  down: 1,
  distance: 10,
  yardLine: 40,
  homeScore: 17,
  awayScore: 10,
  awayTimeouts: 0,
};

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

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekOne: string[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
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

  // The server's play caller left out the kneel and the spike, so a team protecting a late lead
  // kept running plays that instant games never run, and could still score or turn it over.
  it('kneels out the clock with a late lead in a background game', async () => {
    const orchestration = (
      facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
    ).workerOrchestrationService;
    const gameId = weekOne[2]!;
    await facade.executeBackgroundPlay(gameId);
    Object.assign(orchestration.getWorker(gameId)!, LATE_LEAD);

    await facade.executeBackgroundPlay(gameId);

    const [last] = await db
      .select({ play_type: plays.playType, yards_gained: plays.yardsGained })
      .from(plays)
      .where(eq(plays.gameId, gameId))
      .orderBy(desc(plays.sequence))
      .limit(1);
    expect(last).toEqual({ play_type: 'kneel', yards_gained: -1 });
    expect(orchestration.getWorker(gameId)!.isCompleted).toBe(true);
  });

  it('kneels out the clock with a late lead in a live game', async () => {
    const gameId = weekOne[0]!;
    await facade.executeLivePlay(gameId, 'auto');
    const live = (facade as unknown as { liveGameService: LiveGameService }).liveGameService;
    Object.assign(live.getState(gameId)!.worker, LATE_LEAD);

    const { play, gameState } = await facade.executeLivePlay(gameId, 'auto');

    expect(play.playType).toBe('kneel');
    expect(play.yardsGained).toBe(-1);
    expect(gameState.isCompleted).toBe(true);
  });
});
