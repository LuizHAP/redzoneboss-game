import { games, seasons } from '@endzone/database/schema/schema';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, readLiveSituation } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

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

// Live and background games had no timeouts: a defense behind late watched the leader run 30-40
// seconds off the clock on every snap.
describe('timeouts in a live game', () => {
  it('lets a defense behind late stop the clock after a run in bounds', async () => {
    let ranInBounds = false;
    // A run can score, fumble or draw a flag; the test runs it again until one ends in bounds.
    for (let attempt = 0; attempt < 20 && !ranInBounds; attempt++) {
      await editLiveSituation(gameId, {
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
      ranInBounds =
        play.result === 'rush' &&
        play.points === 0 &&
        (await readLiveSituation(gameId)).possession === 'home';
      if (ranInBounds) expect(gameState).toMatchObject({ homeTimeouts: 3, awayTimeouts: 2 });
    }

    const situation = await readLiveSituation(gameId);
    expect(ranInBounds).toBe(true);
    expect(situation.awayTimeouts).toBe(2);
    expect(situation.timeRemaining).toBeGreaterThanOrEqual(102);
    expect(situation.timeRemaining).toBeLessThanOrEqual(105);
  });

  it('gives both teams their three timeouts back at halftime', async () => {
    await editLiveSituation(gameId, {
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

    const situation = await readLiveSituation(gameId);
    expect(situation.quarter).toBe(3);
    expect(situation.homeTimeouts).toBe(3);
    expect(situation.awayTimeouts).toBe(3);
  });
});
