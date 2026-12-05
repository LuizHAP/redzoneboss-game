import { games, seasons } from '@endzone/database/schema/schema';
import { levelInForce } from '@endzone/league/services/teamAggressiveness/levelInForce';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, liveWorkerOf } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let gameId: string;

beforeEach(async () => {
  const db = await initTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [game] = await db.select().from(games).where(eq(games.seasonId, season!.id)).limit(1);
  gameId = game!.id;
  vi.spyOn(console, 'log').mockImplementation(() => {});
  await backgroundGameSimulation.executeLiveOpeningKickoff(gameId, 'home', 0);
});

describe('the level a live play carries', () => {
  it('is the offense level at the snap, before the play moves the score and the clock', async () => {
    const facade = backgroundGameSimulation.getInstance();
    await editLiveSituation(gameId, {
      homeScore: 0,
      awayScore: 14,
      quarter: 4,
      timeRemaining: 200,
      possession: 'home',
      down: 1,
      distance: 10,
      yardLine: 30,
    });
    const before = await liveWorkerOf(facade, gameId);

    const { play } = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');

    expect(play.offense).toBe('home');
    expect(play.aggressiveness).toBe(levelInForce(before, 'home'));
    expect(play.aggressiveness).toBe('aggressive');
  });

  it('is the fixed level when the coach fixed one', async () => {
    await editLiveSituation(gameId, (situation) => {
      Object.assign(situation, {
        homeScore: 0,
        awayScore: 14,
        quarter: 4,
        timeRemaining: 200,
        possession: 'home',
        down: 1,
        distance: 10,
        yardLine: 30,
      });
      situation.coachLevels = { home: 'conservative' };
    });

    const { play } = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');

    expect(play.aggressiveness).toBe('conservative');
  });
});
