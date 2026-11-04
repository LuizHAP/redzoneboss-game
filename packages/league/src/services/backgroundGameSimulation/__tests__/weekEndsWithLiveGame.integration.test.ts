import { decidedPlays, games, seasons } from '@endzone/database/schema/schema';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq, ne } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

// The week's other games are shown up to the live game's clock. A game tied at the end of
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
  });

  it('shows a game of the week that ends past the live clock to its end', async () => {
    await backgroundGameSimulation.executeLiveOpeningKickoff(userGameId, 'home', 0);
    const [late] = await db
      .select({ gameId: decidedPlays.gameId })
      .from(decidedPlays)
      .where(eq(decidedPlays.isFinal, true))
      .limit(1);
    await db
      .update(decidedPlays)
      .set({ elapsedStart: 99_999 })
      .where(and(eq(decidedPlays.gameId, late!.gameId), eq(decidedPlays.isFinal, true)));

    await backgroundGameSimulation.finishLiveGame(userGameId);

    const weekGames = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1), ne(games.id, userGameId)));
    expect(weekGames.find((game) => game.id === late!.gameId)?.status).toBe('completed');
    expect(weekGames.filter((game) => game.status !== 'completed')).toEqual([]);
  });
});
