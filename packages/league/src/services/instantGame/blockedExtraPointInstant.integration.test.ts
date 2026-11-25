import { games, seasons, simulationCalibration } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { simulateGame } from './simulateInstantGame';

const SEEDS = [1, 2, 3, 4, 5, 6];
const LONG = 120_000;

let db: Database;
let gameId: string;

async function playedWith(seed: number) {
  await db
    .update(games)
    .set({ homeScore: 0, awayScore: 0, status: 'scheduled' })
    .where(eq(games.id, gameId));
  return (await simulateGame(db, gameId, { seed })).plays.map((event) => event.description);
}

beforeAll(async () => {
  db = await createTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)))
    .limit(1);
  gameId = game!.id;
  await db
    .update(simulationCalibration)
    .set({ values: { BLOCK_RATE: 1 } })
    .where(eq(simulationCalibration.groupKey, 'EXTRA_POINT'));
});

describe('an instant game and the blocked extra point rate in the database', () => {
  it(
    'blocks every extra point that is no good when the database says so, and replays a seed',
    async () => {
      const descriptions: string[] = [];
      for (const seed of SEEDS) descriptions.push(...(await playedWith(seed)));

      expect(descriptions.some((line) => line.includes('extra point is BLOCKED'))).toBe(true);
      expect(descriptions.some((line) => line.includes('extra point is NO GOOD'))).toBe(false);
      expect(await playedWith(SEEDS[0]!)).toEqual(await playedWith(SEEDS[0]!));
    },
    LONG
  );
});
