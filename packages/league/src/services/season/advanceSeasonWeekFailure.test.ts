import { coachFirings } from '@endzone/database/schema/coachFirings';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import {
  careerSeasonForTest,
  missPlayoffsForTest,
  seasonRow,
} from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';

const failNextStage = vi.hoisted(() => ({ on: false }));
vi.mock('./stages/advanceSeasonStage', async (original) => {
  const real = await original<typeof import('./stages/advanceSeasonStage')>();
  return {
    advanceSeasonStage: (...args: Parameters<typeof real.advanceSeasonStage>) => {
      if (failNextStage.on) {
        failNextStage.on = false;
        throw new Error('Database down');
      }
      return real.advanceSeasonStage(...args);
    },
  };
});

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await missPlayoffsForTest(db, seasonId, 'team-gb');
  await advanceSeasonWeek(db, { seasonId, week: 17 });
  await advanceSeasonWeek(db, { seasonId, week: 18, weekPlayer: weekPlayerForTest(db) });
});

describe('a failure while the regular season closes', () => {
  it('keeps no firing when the stage change throws', async () => {
    const other = await careerSeasonForTest(db, 'team-kc');
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 0, awayScore: 30 })
      .where(and(eq(games.seasonId, other.seasonId), lte(games.week, 16)));
    failNextStage.on = true;

    await expect(advanceSeasonWeek(db, { seasonId: other.seasonId, week: 17 })).rejects.toThrow(
      'Database down'
    );

    expect(
      await db.select().from(coachFirings).where(eq(coachFirings.seasonId, other.seasonId))
    ).toEqual([]);
  });
});

describe('a failure while a playoff round closes', () => {
  it('leaves the season at that round, the earlier ones closed, and the next try closes it', async () => {
    failNextStage.on = true;

    await expect(
      advanceSeasonWeek(db, { seasonId, week: 19, weekPlayer: weekPlayerForTest(db) })
    ).rejects.toThrow('Database down');
    expect(await seasonRow(db, seasonId)).toMatchObject({ currentWeek: 19, status: 'playoffs' });
    const conference = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 20)));
    expect(conference).toHaveLength(0);

    expect(
      await advanceSeasonWeek(db, { seasonId, week: 19, weekPlayer: weekPlayerForTest(db) })
    ).toMatchObject({ currentWeek: 20, transition: 'round_scheduled' });
  }, 180_000);
});
