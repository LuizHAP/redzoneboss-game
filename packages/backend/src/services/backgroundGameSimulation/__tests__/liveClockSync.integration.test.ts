import { and, eq, ne } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

function elapsedSeconds(quarter: number, timeRemaining: string | null): number {
  const [minutes, seconds] = (timeRemaining ?? '15:00').split(':').map(Number);
  return (quarter - 1) * 900 + (900 - (minutes! * 60 + seconds!));
}

describe('background games while the user plays a game of the same week', () => {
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

  // On wall-clock timers they lagged a fast player (still in Q1 when the user's game
  // ended) and outran a slow one.
  it('keep pace with the live game clock', async () => {
    let live = await backgroundGameSimulation.executeLivePlay(userGameId, 'run');
    for (let play = 0; play < 400 && live.gameState.quarter < 3; play++) {
      live = await backgroundGameSimulation.executeLivePlay(
        userGameId,
        play % 2 === 0 ? 'pass' : 'run'
      );
    }
    const userGame = (await db.select().from(games).where(eq(games.id, userGameId)))[0]!;
    const liveElapsed = elapsedSeconds(userGame.quarter, userGame.timeRemaining);

    const backgroundGames = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1), ne(games.id, userGameId)));

    expect(liveElapsed).toBeGreaterThanOrEqual(1800);
    for (const game of backgroundGames) {
      const elapsed = elapsedSeconds(game.quarter, game.timeRemaining);
      expect(elapsed).toBeGreaterThanOrEqual(liveElapsed);
      expect(elapsed).toBeLessThan(liveElapsed + 120);
    }

    // The front polled the week's status every 5 seconds, each poll reading two team records
    // per game from the database; the live play now sends the games it just synced.
    expect(live.week.map((game) => game.id).sort()).toEqual(
      backgroundGames.map((game) => game.id).sort()
    );
    for (const game of backgroundGames) {
      const sent = live.week.find((line) => line.id === game.id)!;
      expect(sent).toMatchObject({ homeScore: game.homeScore, awayScore: game.awayScore });
      expect(elapsedSeconds(sent.quarter, sent.timeRemaining)).toBeGreaterThanOrEqual(liveElapsed);
    }
  });

  it('ignores a resume, so the timers cannot run ahead of the live game', () => {
    backgroundGameSimulation.resumeWeekSimulation(1, 'fast');

    expect(vi.getTimerCount()).toBe(0);
  });
});
