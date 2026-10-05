import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

let gameId: string;
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  const db = await initTestDatabase();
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
  await facade.executeLivePlay(gameId, 'auto');
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

const liveWorker = (): BackgroundGameWorker =>
  (facade as unknown as { liveGameService: LiveGameService }).liveGameService.getState(gameId)!
    .worker;

// Live and background games had no timeouts: a defense behind late watched the leader run 30-40
// seconds off the clock on every snap.
describe('timeouts in a live game', () => {
  it('lets a defense behind late stop the clock after a run in bounds', async () => {
    const worker = liveWorker();
    let ranInBounds = false;
    // A run can score, fumble or draw a flag; the test runs it again until one ends in bounds.
    for (let attempt = 0; attempt < 20 && !ranInBounds; attempt++) {
      Object.assign(worker, {
        quarter: 4,
        timeRemaining: 110,
        possession: 'home',
        down: 1,
        distance: 10,
        yardLine: 30,
        homeScore: 14,
        awayScore: 7,
        homeTimeouts: 3,
        awayTimeouts: 3,
      });
      const { play, gameState } = await facade.executeLivePlay(gameId, 'run');
      ranInBounds = play.result === 'rush' && play.points === 0 && worker.possession === 'home';
      if (ranInBounds) expect(gameState).toMatchObject({ homeTimeouts: 3, awayTimeouts: 2 });
    }

    expect(ranInBounds).toBe(true);
    expect(worker.awayTimeouts).toBe(2);
    expect(worker.timeRemaining).toBeGreaterThanOrEqual(102);
    expect(worker.timeRemaining).toBeLessThanOrEqual(105);
  });

  it('gives both teams their three timeouts back at halftime', async () => {
    const worker = liveWorker();
    Object.assign(worker, {
      quarter: 2,
      timeRemaining: 3,
      possession: 'home',
      down: 1,
      distance: 10,
      yardLine: 20,
      homeScore: 0,
      awayScore: 0,
      homeTimeouts: 0,
      awayTimeouts: 1,
    });

    await facade.executeLivePlay(gameId, 'run');

    expect(worker.quarter).toBe(3);
    expect(worker.homeTimeouts).toBe(3);
    expect(worker.awayTimeouts).toBe(3);
  });
});
