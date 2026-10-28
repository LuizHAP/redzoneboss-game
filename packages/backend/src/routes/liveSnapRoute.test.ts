import { games, seasons } from '@endzone/database/schema/schema';
import { and, eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';

import simulationRouter from './simulation';

import { errorHandler } from '@/middleware/errorHandler';
import { initTestDatabase } from '@/tests/testDatabase';

let weekOne: string[];
const app = express();
app.use(express.json());
app.use('/api/simulation', simulationRouter);
app.use(errorHandler);

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekOne = (
    await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  ).map((game) => game.id);
});

const play = (gameId: string, body: object) =>
  request(app).post(`/api/simulation/game/${gameId}/play`).send(body);

describe('the snap number on the live game routes', () => {
  it('answers a play with the number of the next one, and a retry with the same play', async () => {
    const gameId = weekOne[0]!;

    const made = await play(gameId, { playType: 'auto', snap: 0 });
    const retried = await play(gameId, { playType: 'auto', snap: 0 });

    expect(made.status).toBe(200);
    expect(made.body.data.nextSnap).toBe(1);
    expect(retried.status).toBe(200);
    expect(retried.body.data.play).toEqual(made.body.data.play);
  });

  it('answers 409 with the current number to a snap from the past or the future', async () => {
    const gameId = weekOne[0]!;

    const response = await play(gameId, { playType: 'auto', snap: 7 });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ success: false, code: 'STALE_SNAP', currentSnap: 1 });
  });

  it('refuses a snap that is not a whole number from zero', async () => {
    const response = await play(weekOne[1]!, { playType: 'auto', snap: -1 });

    expect(response.status).toBe(400);
  });

  it('answers a kickoff asked twice with the same kickoff', async () => {
    const gameId = weekOne[2]!;
    const kickoff = () =>
      request(app)
        .post(`/api/simulation/game/${gameId}/kickoff`)
        .send({ receivingTeam: 'away', snap: 0 });

    const first = await kickoff();
    const second = await kickoff();

    expect(first.status).toBe(200);
    expect(first.body.data.nextSnap).toBe(1);
    expect(second.status).toBe(200);
    expect(second.body.data.kickoff).toEqual(first.body.data.kickoff);
  });

  it('answers Sim to End with the number the game ended on', async () => {
    // A week has one live game. The tests above already started one, which decided this game as a
    // background game, so playing it live too would finalize it twice.
    await initTestDatabase();
    const gameId = weekOne[3]!;

    const response = await request(app).post(`/api/simulation/game/${gameId}/finish`).send({});

    expect(response.status).toBe(200);
    expect(response.body.data.gameState.isCompleted).toBe(true);
    expect(response.body.data.nextSnap).toBeGreaterThan(100);
  });
});
