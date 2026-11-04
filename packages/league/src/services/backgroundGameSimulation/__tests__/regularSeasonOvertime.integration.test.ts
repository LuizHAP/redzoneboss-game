import { games, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { oneGamePerWeek } from '@endzone/league/testing/weekGameTestHelpers';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

describe('overtime in a regular-season live game', () => {
  let db: Db;
  let weekOne: string[];

  beforeAll(async () => {
    db = await initTestDatabase();
    // No roll of the game's own generator succeeds, so no run can break free and score:
    // only the clock decides how these games end.
    vi.spyOn(RandomGenerator.prototype, 'rollSuccess').mockReturnValue(false);
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    weekOne = (await oneGamePerWeek(seasonId, 3)).map((game) => game.id);
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  // A flag takes a few seconds off without running out the clock, so the offense keeps
  // running until the period is over.
  async function tiedWithSecondsLeftIn(gameId: string, quarter: number) {
    await db
      .update(games)
      .set({ status: 'in_progress', quarter, timeRemaining: '0:20', homeScore: 17, awayScore: 17 })
      .where(eq(games.id, gameId));
    let live = await backgroundGameSimulation.executeLivePlay(gameId, 'run');
    for (let snap = 1; snap < 6 && live.gameState.quarter === quarter; snap++) {
      if (live.gameState.isCompleted) break;
      live = await backgroundGameSimulation.executeLivePlay(gameId, 'run');
    }
    return live;
  }

  it('plays a single 10-minute overtime period', async () => {
    const live = await tiedWithSecondsLeftIn(weekOne[0]!, 4);

    const [minutes, seconds] = live.gameState.timeRemaining.split(':').map(Number);
    const clock = minutes! * 60 + seconds!;
    expect(live.gameState.quarter).toBe(5);
    expect(clock).toBeGreaterThan(540);
    expect(clock).toBeLessThanOrEqual(600);
  });

  it('keeps the points of regulation out of the overtime column', async () => {
    const live = await tiedWithSecondsLeftIn(weekOne[2]!, 4);

    expect(live.gameState.quarter).toBe(5);
    expect(live.gameState.homeByQuarter).toEqual([0, 0, 0, 17, 0]);
    expect(live.gameState.awayByQuarter).toEqual([0, 0, 0, 17, 0]);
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
