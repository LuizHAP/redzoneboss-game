import { and, eq, ne } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

// The week's other games are played up to the live game's clock. A game tied at the end of
// regulation went into overtime, past the clock of a live game that had just ended, and was
// never played again: it stayed "LIVE" on the scoreboard until the user advanced the week.
describe('the week when the live game ends', () => {
  let db: Db;
  let seasonId: string;
  let userGameId: string;

  beforeAll(async () => {
    db = await initTestDatabase();
    seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!
      .id;
    userGameId = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
        .limit(1)
    )[0]!.id;
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, userGameId, 'fast');
  });

  afterAll(async () => {
    await backgroundGameSimulation.stopAll();
    vi.useRealTimers();
  });

  it('plays out a game of the week that goes to overtime', async () => {
    const orchestration = (
      (
        backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
      ).getInstance() as unknown as { workerOrchestrationService: WorkerOrchestrationService }
    ).workerOrchestrationService;
    const tiedGameId = [...orchestration.getWeekGameIds(1)!].find((id) => id !== userGameId)!;
    const tied = orchestration.getWorker(tiedGameId)!;
    // No roll succeeds, so nobody scores in the last seconds and the game goes to overtime
    vi.spyOn(tied.rng, 'rollSuccess').mockReturnValue(false);
    Object.assign(tied, { quarter: 4, timeRemaining: 5, homeScore: 10, awayScore: 10 });

    await backgroundGameSimulation.finishLiveGame(userGameId);

    const weekGames = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1), ne(games.id, userGameId)));
    expect(weekGames.find((game) => game.id === tiedGameId)).toMatchObject({
      status: 'completed',
      quarter: 5,
    });
    expect(weekGames.filter((game) => game.status !== 'completed')).toEqual([]);
  });
});
