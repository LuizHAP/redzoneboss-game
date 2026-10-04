import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

describe('overtime in a regular-season live game', () => {
  let db: Db;
  let weekOne: string[];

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
  });

  // Enough clock for the opening kickoff (at most 8 seconds) but not for the run after it.
  async function tiedWithSecondsLeftIn(gameId: string, quarter: number) {
    await db
      .update(games)
      .set({ status: 'in_progress', quarter, timeRemaining: '0:20', homeScore: 17, awayScore: 17 })
      .where(eq(games.id, gameId));
    return backgroundGameSimulation.executeLivePlay(gameId, 'run');
  }

  it('plays a single 10-minute overtime period', async () => {
    const live = await tiedWithSecondsLeftIn(weekOne[0]!, 4);

    const [minutes, seconds] = live.gameState.timeRemaining.split(':').map(Number);
    const clock = minutes! * 60 + seconds!;
    expect(live.gameState.quarter).toBe(5);
    expect(clock).toBeGreaterThan(540);
    expect(clock).toBeLessThanOrEqual(600);
  });

  // Still tied when overtime ran out, the game started a second overtime period.
  it('ends a game still tied after overtime as a tie', async () => {
    const gameId = weekOne[1]!;
    const live = await tiedWithSecondsLeftIn(gameId, 5);

    expect(live.gameState.quarter).toBe(5);
    expect(live.gameState.isCompleted).toBe(true);
    const game = (await db.select().from(games).where(eq(games.id, gameId)))[0]!;
    expect(game.quarter).toBe(5);
    expect(game.status).toBe('completed');
    expect(game.homeScore).toBe(game.awayScore);
  });
});
