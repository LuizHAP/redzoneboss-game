import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { careerSeasonForTest, seasonRow } from '../../testing/careerSeasonForTest';

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
});

const playoffGames = () =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), isNotNull(games.playoffRound)));

describe('advancing a career season through the end of the regular season', () => {
  it('moves an ordinary week on with no stage change', async () => {
    const advanced = await advanceSeasonWeek(db, { seasonId, week: 16 });

    expect(advanced).toMatchObject({ currentWeek: 17, status: 'regular', transition: null });
    expect(await playoffGames()).toHaveLength(0);
  });

  it("starts the playoffs when the 2026 schedule's empty week 17 closes", async () => {
    const advanced = await advanceSeasonWeek(db, { seasonId, week: 17 });

    expect(advanced).toMatchObject({
      currentWeek: 18,
      status: 'playoffs',
      transition: 'playoffs_started',
    });
    expect(await playoffGames()).toHaveLength(6);
  });

  it('schedules the Wild Card round once when week 17 is closed twice', async () => {
    await advanceSeasonWeek(db, { seasonId, week: 17 });
    const again = await advanceSeasonWeek(db, { seasonId, week: 17 });

    expect(again).toMatchObject({ currentWeek: 18, transition: null });
    expect(await playoffGames()).toHaveLength(6);
    expect(await seasonRow(db, seasonId)).toMatchObject({ currentWeek: 18, status: 'playoffs' });
  });

  it('refuses to advance a completed season', async () => {
    await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, seasonId));

    await expect(advanceSeasonWeek(db, { seasonId, week: 22 })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  // A late advance of week 16 set the playoff season back to week 17.
  it('refuses a stale week the season already moved past, leaving the season where it is', async () => {
    await advanceSeasonWeek(db, { seasonId, week: 17 });

    await expect(advanceSeasonWeek(db, { seasonId, week: 16 })).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(await seasonRow(db, seasonId)).toMatchObject({ currentWeek: 18, status: 'playoffs' });
  });
});
