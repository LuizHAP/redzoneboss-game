import { games, seasons, simulationCalibration } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { simulateGame } from './simulateInstantGame';

const SEEDS = [1, 2, 3, 4, 5, 6];
const LONG = 120_000;

let db: Database;
let gameId: string;

async function completionShare(): Promise<number> {
  let completed = 0;
  let thrown = 0;
  for (const seed of SEEDS) {
    await db
      .update(games)
      .set({ homeScore: 0, awayScore: 0, status: 'scheduled' })
      .where(eq(games.id, gameId));
    const { plays } = await simulateGame(db, gameId, { seed });
    for (const event of plays) {
      const outcome = event.details.outcome as PlayOutcome | undefined;
      if (outcome?.playType !== 'pass') continue;
      if (outcome.result === 'complete') completed++;
      if (['complete', 'incomplete', 'interception'].includes(outcome.result)) thrown++;
    }
  }
  return completed / thrown;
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
});

describe('an instant game and the calibration in the database', () => {
  it(
    'plays with the numbers the database holds when it starts',
    async () => {
      const before = await completionShare();

      await db
        .update(simulationCalibration)
        .set({ values: { SHORT: 0.2, MEDIUM: 0.2, DEEP: 0.2 } })
        .where(eq(simulationCalibration.groupKey, 'PASS_COMPLETION_RATES'));
      const after = await completionShare();

      expect(before).toBeGreaterThan(0.55);
      expect(after).toBeLessThan(before - 0.15);
    },
    LONG
  );

  it(
    'plays a broken group with its default and still plays the game',
    async () => {
      const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
      await db
        .update(simulationCalibration)
        .set({ values: { SHORT: 7, MEDIUM: 0.58, DEEP: 0.42 } })
        .where(eq(simulationCalibration.groupKey, 'PASS_COMPLETION_RATES'));

      const defaults = DEFAULT_CALIBRATION.PASS_COMPLETION_RATES;
      const share = await completionShare();

      expect(defaults.SHORT).toBe(0.72);
      expect(share).toBeGreaterThan(0.55);
      expect(
        logged.mock.calls.some(([line]) => String(line).includes('PASS_COMPLETION_RATES'))
      ).toBe(true);
      logged.mockRestore();
    },
    LONG
  );
});
