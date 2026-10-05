import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

const MAX_PLAYS = 20;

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

// Runs plays until the shared engine resolves one, and returns the weather it was played in.
async function weatherOfNextPlay(
  worker: BackgroundGameWorker,
  play: () => Promise<unknown>
): Promise<string> {
  const resolvePlay = vi.spyOn(worker.sharedPlayGen!, 'resolvePlay');
  for (let i = 0; i < MAX_PLAYS && resolvePlay.mock.calls.length === 0; i++) await play();
  const weather = resolvePlay.mock.calls[0]![5].weather.type;
  resolvePlay.mockRestore();
  return weather;
}

describe('the weather background and live games are played in', () => {
  // Every background and live game was played in a dome, where passes are completed more often
  // than in the open air most instant games are played in.
  it('is drawn for each game the way instant games draw it', async () => {
    const orchestration = (
      facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
    ).workerOrchestrationService;
    const live = (facade as unknown as { liveGameService: LiveGameService }).liveGameService;
    const liveGame = weekOne[0]!;
    const weathers: string[] = [];

    await facade.executeLivePlay(liveGame, 'auto');
    weathers.push(
      await weatherOfNextPlay(live.getState(liveGame)!.worker, () =>
        facade.executeLivePlay(liveGame, 'auto')
      )
    );
    for (const gameId of weekOne.slice(1)) {
      await facade.executeBackgroundPlay(gameId);
      weathers.push(
        await weatherOfNextPlay(orchestration.getWorker(gameId)!, () =>
          facade.executeBackgroundPlay(gameId)
        )
      );
    }

    expect(weathers).toContain('clear');
  });
});
