import { games } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { resetSeason } from './resetSeason';
import { careerSeasonForTest, seasonRow } from '../../testing/careerSeasonForTest';
import { runOffseason } from '../offseason/runOffseason';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

describe('resetting a career season', () => {
  it("draws a generated season's schedule again and clears its playoffs", async () => {
    const career = await careerSeasonForTest(db);
    await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, career.seasonId));
    const next = await runOffseason(db, career.id, career.seasonId, { coachRenewals: 'automatic' });
    const before = await db.select().from(games).where(eq(games.seasonId, next.seasonId));
    await db
      .update(seasons)
      .set({ status: 'playoffs', currentWeek: 19 })
      .where(eq(seasons.id, next.seasonId));
    await db
      .insert(games)
      .values({ ...before[0]!, id: 'playoff', week: 19, playoffRound: 'wild_card' });

    await resetSeason(db, { seasonId: next.seasonId });

    const after = await db.select().from(games).where(eq(games.seasonId, next.seasonId));
    expect(after).toHaveLength(272);
    expect(after.map((g) => `${g.week}:${g.homeTeamId}:${g.awayTeamId}`).sort()).toEqual(
      before.map((g) => `${g.week}:${g.homeTeamId}:${g.awayTeamId}`).sort()
    );
    expect(
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, next.seasonId), isNotNull(games.playoffRound)))
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.seasonId, next.seasonId), isNotNull(teamStats.playoffSeed)))
    ).toHaveLength(0);
    expect(await seasonRow(db, next.seasonId)).toMatchObject({ status: 'regular', currentWeek: 1 });
  }, 120_000);
});
