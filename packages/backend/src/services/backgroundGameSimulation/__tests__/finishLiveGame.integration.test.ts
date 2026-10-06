import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { getSqlite } from '@/db/connection';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let gameId: string;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(1)
  )[0]!.id;
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

// "Simulate instantly" played the rest of the user's game in the browser with made-up plays,
// and their score was saved as the game's result.
describe('finishing a live game on the server', () => {
  it('plays it out with the server calling every play, and saves how it ended', async () => {
    await backgroundGameSimulation.executeLivePlay(gameId, 'auto');

    const final = await backgroundGameSimulation.finishLiveGame(gameId);

    expect(final.isCompleted).toBe(true);
    const saved = (await db.select().from(games).where(eq(games.id, gameId)))[0]!;
    expect(saved).toMatchObject({
      status: 'completed',
      homeScore: final.homeScore,
      awayScore: final.awayScore,
    });
    const { n } = getSqlite()!
      .prepare('SELECT COUNT(*) AS n FROM plays WHERE game_id = ?')
      .get(gameId) as { n: number };
    expect(n).toBeGreaterThan(100);
  });

  it('returns the final state again once the game is over', async () => {
    const first = (await db.select().from(games).where(eq(games.id, gameId)))[0]!;
    const again = await backgroundGameSimulation.finishLiveGame(gameId);

    expect(again).toMatchObject({
      isCompleted: true,
      homeScore: first.homeScore,
      awayScore: first.awayScore,
    });
  });
});
