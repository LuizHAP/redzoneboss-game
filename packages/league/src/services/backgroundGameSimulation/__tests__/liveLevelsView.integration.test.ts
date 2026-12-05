import { games, seasons } from '@endzone/database/schema/schema';
import { gameLevelsView } from '@endzone/league/services/teamAggressiveness/gameLevelsView';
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

describe('the levels in the live game state', () => {
  it('reads both levels of a saved game before any new snap, fixed only for a fixed side', async () => {
    await editLiveSituation(gameId, (situation) => {
      Object.assign(situation, { homeScore: 0, awayScore: 21, quarter: 4, timeRemaining: 120 });
      situation.coachLevels = { away: 'conservative' };
    });

    const { gameState } = await backgroundGameSimulation.readLiveGame(gameId);

    expect(gameState.aggressiveness.away).toEqual({ level: 'conservative', fixed: true });
    expect(gameState.aggressiveness.home).toEqual({ level: 'aggressive', fixed: false });
  });

  it("reads the levels of the saved rosters, as the next snap's worker would", async () => {
    const db = await initTestDatabase();
    const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
    const week = await db.select().from(games).where(eq(games.seasonId, season!.id));
    const seen = new Set<string>();

    for (const game of week.slice(0, 6)) {
      await backgroundGameSimulation.executeLiveOpeningKickoff(game.id, 'home', 0);
      const expected = gameLevelsView(
        await liveWorkerOf(backgroundGameSimulation.getInstance(), game.id)
      );
      const { gameState } = await backgroundGameSimulation.readLiveGame(game.id);
      expect(gameState.aggressiveness).toEqual(expected);
      seen.add(expected.home.level).add(expected.away.level);
    }

    expect(seen.size).toBeGreaterThan(1);
  }, 60_000);

  it('reads a game saved before the release as automatic', async () => {
    await editLiveSituation(gameId, (situation) => {
      delete situation.coachLevels;
    });

    const { gameState } = await backgroundGameSimulation.readLiveGame(gameId);

    expect(gameState.aggressiveness.home.fixed).toBe(false);
    expect(gameState.aggressiveness.away.fixed).toBe(false);
  });

  it("carries the levels in a played snap's game state", async () => {
    const { gameState } = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');

    expect(['conservative', 'balanced', 'aggressive']).toContain(
      gameState.aggressiveness.home.level
    );
    expect(gameState.aggressiveness.away.fixed).toBe(false);
  });
});
