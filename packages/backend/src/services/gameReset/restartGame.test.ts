import { and, asc, count, eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { restartGame } from './restartGame';

import { games, plays, seasons, teamGameStats } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let game: typeof games.$inferSelect;

async function playedTo(status: 'in_progress' | 'completed') {
  await db
    .update(games)
    .set({ status, homeScore: 17, awayScore: 7, quarter: 4, timeRemaining: '0:00' })
    .where(eq(games.id, game.id));
  await db.delete(plays).where(eq(plays.gameId, game.id));
  await db.delete(teamGameStats).where(eq(teamGameStats.gameId, game.id));
  await db.insert(plays).values({
    id: `${game.id}-p1`,
    gameId: game.id,
    quarter: 1,
    time: '10:00',
    down: 1,
    distance: 10,
    yardLine: 25,
    playType: 'run',
    result: 'gain',
    yardsGained: 4,
    description: 'Run for 4',
    teamId: game.homeTeamId,
  });
  await db
    .insert(teamGameStats)
    .values({ id: `${game.id}-box`, gameId: game.id, teamId: game.homeTeamId });
}

async function stored() {
  return {
    game: (await db.select().from(games).where(eq(games.id, game.id)))[0]!,
    plays: (await db.select({ n: count() }).from(plays).where(eq(plays.gameId, game.id)))[0]!.n,
    boxScore: (
      await db.select({ n: count() }).from(teamGameStats).where(eq(teamGameStats.gameId, game.id))
    )[0]!.n,
  };
}

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  game = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .orderBy(asc(games.id))
      .limit(1)
  )[0]!;
});

describe('restartGame', () => {
  const forgetLiveGame = vi.fn();
  beforeEach(() => forgetLiveGame.mockClear());

  it('puts a game in progress back to its kickoff and forgets its live game', async () => {
    await playedTo('in_progress');

    expect(await restartGame(game.id, forgetLiveGame, db)).toBe('restarted');

    const after = await stored();
    expect(after.game).toMatchObject({
      status: 'scheduled',
      homeScore: 0,
      awayScore: 0,
      quarter: 0,
      timeRemaining: '15:00',
    });
    expect(after.plays).toBe(0);
    expect(after.boxScore).toBe(0);
    expect(forgetLiveGame).toHaveBeenCalledWith(game.id);
  });

  it('refuses a finished game and leaves it, its plays and its box score as they were', async () => {
    await playedTo('completed');
    const before = await stored();

    expect(await restartGame(game.id, forgetLiveGame, db)).toBe('finished');

    expect(await stored()).toEqual(before);
    expect(forgetLiveGame).not.toHaveBeenCalled();
  });

  it('says when the game does not exist', async () => {
    expect(await restartGame('no-such-game', forgetLiveGame, db)).toBe('not_found');
    expect(forgetLiveGame).not.toHaveBeenCalled();
  });
});
