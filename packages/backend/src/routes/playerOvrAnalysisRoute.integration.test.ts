import { players } from '@endzone/database/schema/schema';
import { generatePlayerAttributes } from '@endzone/engine/roster/attributeGenerator';
import { eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';

import { ovrRouter } from './ovr';

import { errorHandler } from '@/middleware/errorHandler';
import { initTestDatabase } from '@/tests/testDatabase';

const app = express();
app.use(express.json());
app.use('/api/ovr', ovrRouter);
app.use(errorHandler);

let quarterback: typeof players.$inferSelect;

beforeAll(async () => {
  const db = await initTestDatabase();
  quarterback = (await db.select().from(players).where(eq(players.position, 'QB')).limit(1))[0]!;
});

// Jordan Love's card read 85, and the OVR analysis read Overall Rating 50 with every attribute at
// 50: the window sent made-up attributes the calculator didn't know.
describe('GET /api/ovr/player/:playerId', () => {
  it("answers the card's OVR and the attributes the game plays the player with", async () => {
    const response = await request(app).get(`/api/ovr/player/${quarterback.id}`);

    expect(response.status).toBe(200);
    const { overallRating, breakdown } = response.body.data as {
      overallRating: number;
      breakdown: { attributeName: string; value: number; weight: number; contribution: number }[];
    };
    expect(overallRating).toBe(quarterback.overallRating);
    const { attributes } = generatePlayerAttributes(
      quarterback.id,
      'QB',
      quarterback.overallRating
    );
    expect(Object.fromEntries(breakdown.map((row) => [row.attributeName, row.value]))).toEqual(
      attributes
    );
    for (const row of breakdown) {
      expect(row.weight).toBeGreaterThan(0);
      expect(row.contribution).toBeCloseTo(row.value * row.weight);
    }
  });

  it('answers 404 for a player that does not exist', async () => {
    const response = await request(app).get('/api/ovr/player/no-such-player');

    expect(response.status).toBe(404);
  });
});
