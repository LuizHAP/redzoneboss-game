import { RETURN_TOUCHDOWN } from '@endzone/shared/constants/nfl.constants';
import { and, asc, count, eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, playerStats, plays, seasons, teamGameStats, teamStats } from '@/db/schema/schema';
import { errorHandler } from '@/middleware/errorHandler';
import { scheduleRouter } from '@/routes/schedule';
import { RandomGenerator } from '@/simulation/randomGenerator';
import { initTestDatabase } from '@/tests/testDatabase';

const app = express();
app.use(express.json());
app.use('/api/schedule', scheduleRouter);
app.use(errorHandler);

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let seasonId: string;
let weekOneGameIds: string[];

const restart = (gameId: string) => request(app).post(`/api/schedule/game/${gameId}/reset`);

async function playCount(gameId: string) {
  return (await db.select({ n: count() }).from(plays).where(eq(plays.gameId, gameId)))[0]!.n;
}

async function snapshot(gameId: string) {
  return {
    game: (await db.select().from(games).where(eq(games.id, gameId)))[0],
    plays: await playCount(gameId),
    boxScore: await db
      .select()
      .from(teamGameStats)
      .where(eq(teamGameStats.gameId, gameId))
      .orderBy(asc(teamGameStats.teamId)),
    standings: await db
      .select()
      .from(teamStats)
      .where(eq(teamStats.seasonId, seasonId))
      .orderBy(asc(teamStats.teamId)),
    playerStats: await db
      .select()
      .from(playerStats)
      .where(eq(playerStats.seasonId, seasonId))
      .orderBy(asc(playerStats.playerId)),
  };
}

beforeAll(async () => {
  db = await initTestDatabase();
  seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!.id;
  weekOneGameIds = (
    await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .orderBy(asc(games.id))
  ).map(({ id }) => id);
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

// Reloading the page of a finished game restarted it: its result stayed in the standings and the
// players' season stats, and playing it again counted it twice.
describe('restarting a finished game', () => {
  it('is refused, and the game, its plays, its box score and the season stay as they were', async () => {
    const gameId = weekOneGameIds[0]!;
    await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
    await backgroundGameSimulation.finishLiveGame(gameId);
    const before = await snapshot(gameId);
    expect(before.game?.status).toBe('completed');
    expect(before.boxScore).toHaveLength(2);

    const response = await restart(gameId);

    expect(response.status).toBe(409);
    expect(await snapshot(gameId)).toEqual(before);
  });
});

// Coming back to a game in progress restarted it in the database, but the server kept playing the
// old game from memory: the kickoff answered 409 and the plays went on from the old score.
describe('restarting a game in progress', () => {
  it('starts a new game from the kickoff, without restarting the server', async () => {
    const gameId = weekOneGameIds[1]!;
    for (let snap = 0; snap < 3; snap++)
      await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
    expect(await playCount(gameId)).toBeGreaterThan(0);

    const response = await restart(gameId);
    expect(response.status).toBe(200);

    const rollSuccess = RandomGenerator.prototype.rollSuccess;
    vi.spyOn(RandomGenerator.prototype, 'rollSuccess').mockImplementation(function (
      this: RandomGenerator,
      probability: number
    ) {
      return probability === RETURN_TOUCHDOWN.KICKOFF ? false : rollSuccess.call(this, probability);
    });
    try {
      const { gameState } = await backgroundGameSimulation.executeLiveOpeningKickoff(
        gameId,
        'home'
      );

      expect(gameState).toMatchObject({
        homeScore: 0,
        awayScore: 0,
        quarter: 1,
        possession: 'home',
      });
      expect(await playCount(gameId)).toBeLessThanOrEqual(1);
    } finally {
      vi.restoreAllMocks();
    }
  });
});
