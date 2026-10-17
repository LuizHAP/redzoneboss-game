import {
  games,
  liveGames,
  playerStats,
  plays,
  seasons,
  teamGameStats,
  teamStats,
} from '@endzone/database/schema/schema';
import { and, asc, eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { v4 as uuidv4 } from 'uuid';
import { beforeEach, describe, expect, it } from 'vitest';

import simulationRouter from './simulation';

import { errorHandler } from '@/middleware/errorHandler';
import { initTestDatabase } from '@/tests/testDatabase';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let seasonId: string;
let weekOne: Array<typeof games.$inferSelect>;
const app = express();
app.use(express.json());
app.use('/api/simulation', simulationRouter);
app.use(errorHandler);

beforeEach(async () => {
  db = await initTestDatabase();
  seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!.id;
  weekOne = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
});

const readState = (gameId: string) => request(app).get(`/api/simulation/game/${gameId}/state`);

async function everythingSavedOf(gameId: string) {
  return {
    game: await db.select().from(games).where(eq(games.id, gameId)),
    situation: await db.select().from(liveGames).where(eq(liveGames.gameId, gameId)),
    plays: await db
      .select()
      .from(plays)
      .where(eq(plays.gameId, gameId))
      .orderBy(asc(plays.sequence)),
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

describe('GET /api/simulation/game/:gameId/state', () => {
  it('answers a game in progress where its last play left it, with its plays', async () => {
    const gameId = weekOne[0]!.id;
    let last: { gameState: unknown; nextDown: unknown; nextSnap: number } | undefined;
    for (let snap = 0; snap < 5; snap++) {
      const played = await request(app)
        .post(`/api/simulation/game/${gameId}/play`)
        .send({ playType: 'auto', snap });
      last = played.body.data;
    }

    const response = await readState(gameId);

    expect(response.status).toBe(200);
    expect(response.body.data.gameState).toEqual(last!.gameState);
    expect(response.body.data.nextDown).toEqual(last!.nextDown);
    expect(response.body.data.nextSnap).toBe(5);
    const saved = await db.select().from(plays).where(eq(plays.gameId, gameId));
    expect(response.body.data.plays).toHaveLength(saved.length);
  });

  it('answers a game not started yet at snap 0, with no plays', async () => {
    const response = await readState(weekOne[1]!.id);

    expect(response.status).toBe(200);
    expect(response.body.data.nextSnap).toBe(0);
    expect(response.body.data.plays).toEqual([]);
  });

  // Opening a finished game's page asked the server to restart it, which had to refuse; the page
  // now only reads it.
  it('answers a finished game with its final state and changes nothing', async () => {
    const gameId = weekOne[3]!.id;
    await request(app)
      .post(`/api/simulation/game/${gameId}/play`)
      .send({ playType: 'auto', snap: 0 });
    const finished = await request(app).post(`/api/simulation/game/${gameId}/finish`);
    const before = await everythingSavedOf(gameId);
    expect(before.game[0]?.status).toBe('completed');
    expect(before.boxScore).toHaveLength(2);

    const response = await readState(gameId);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject(finished.body.data);
    expect(response.body.data.gameState.isCompleted).toBe(true);
    expect(await everythingSavedOf(gameId)).toEqual(before);
  });

  it('starts over, once, a game left in progress with no saved situation', async () => {
    const game = weekOne[2]!;
    await db
      .update(games)
      .set({ status: 'in_progress', homeScore: 7, quarter: 2, timeRemaining: '8:00' })
      .where(eq(games.id, game.id));
    await db.insert(plays).values({
      id: uuidv4(),
      gameId: game.id,
      quarter: 1,
      time: '12:00',
      down: 1,
      distance: 10,
      yardLine: 25,
      playType: 'run',
      result: 'touchdown',
      yardsGained: 75,
      description: 'Played before situations were saved',
      teamId: game.homeTeamId,
      isScoring: true,
    });

    const response = await readState(game.id);

    expect(response.body.data.nextSnap).toBe(0);
    expect(response.body.data.plays).toEqual([]);
    const [after] = await db.select().from(games).where(eq(games.id, game.id));
    expect(after).toMatchObject({ status: 'scheduled', homeScore: 0, awayScore: 0 });
    expect(await db.select().from(liveGames).where(eq(liveGames.gameId, game.id))).toEqual([]);
  });
});
