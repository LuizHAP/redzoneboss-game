import { and, eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import simulationRouter from './simulation';

import { games, seasons } from '@/db/schema/schema';
import { errorHandler } from '@/middleware/errorHandler';
import { backgroundGameSimulation } from '@/services/backgroundGameSimulation/backgroundGameSimulation';
import { initTestDatabase } from '@/tests/testDatabase';

let gameId: string;
const app = express();
app.use(express.json());
app.use('/api/simulation', simulationRouter);
app.use(errorHandler);

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  )[0]!.id;
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

describe('POST /api/simulation/game/:gameId/kickoff', () => {
  it('refuses a receiving team other than home or away', async () => {
    const response = await request(app)
      .post(`/api/simulation/game/${gameId}/kickoff`)
      .send({ receivingTeam: 'visitors' });

    expect(response.status).toBe(400);
  });

  it('kicks off to the team the coin toss gave the ball', async () => {
    const response = await request(app)
      .post(`/api/simulation/game/${gameId}/kickoff`)
      .send({ receivingTeam: 'away' });

    expect(response.status).toBe(200);
    expect(response.body.data.kickoff).toMatchObject({
      kickingTeam: 'home',
      receivingTeam: 'away',
    });
  });

  it('refuses to kick off the same game twice', async () => {
    const response = await request(app)
      .post(`/api/simulation/game/${gameId}/kickoff`)
      .send({ receivingTeam: 'home' });

    expect(response.status).toBe(409);
  });
});
