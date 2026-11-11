import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games } from '@endzone/database/schema/games';
import { offseasonPlayerChanges } from '@endzone/database/schema/offseasonPlayerChanges';
import { players } from '@endzone/database/schema/players';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { runOffseason } from './runOffseason';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

const LONG = 120_000;
let db: Database;
let queries: QueryCounter;
let one: { id: string; seasonId: string };
let two: { id: string; seasonId: string };

beforeEach(async () => {
  queries = new QueryCounter();
  db = await createTestDatabase({ logger: queries });
  one = await careerSeasonForTest(db, 'team-gb');
  two = await careerSeasonForTest(db, 'team-gb');
  await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, one.seasonId));
}, LONG);

async function roster(careerId: string) {
  const r = rosterOf(db, { careerId });
  return db
    .select({
      id: r.id,
      teamId: r.teamId,
      status: r.status,
      position: r.position,
      age: r.age,
      rating: r.overallRating,
      depth: r.depthChartPosition,
      contract: r.contractYears,
    })
    .from(r)
    .orderBy(r.id);
}

const positionsByTeam = (rows: Awaited<ReturnType<typeof roster>>) => {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    if (row.status === 'retired' || row.teamId === null) continue;
    const key = `${row.teamId}:${row.position}:${row.status}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
};

describe('the offseason of one career', () => {
  it(
    'ages, rates, retires and replaces its players, and opens the next year',
    async () => {
      const before = await roster(one.id);
      const next = await runOffseason(db, one.id, one.seasonId);

      expect(next).toMatchObject({ year: 2027, seasonNumber: 2, opened: true });
      const after = new Map((await roster(one.id)).map((row) => [row.id, row]));
      const retired = before.filter((p) => after.get(p.id)!.status === 'retired');
      for (const player of before) {
        expect(after.get(player.id)!.age).toBe(player.age + 1);
      }
      expect(before.filter((p) => after.get(p.id)!.rating !== p.rating).length).toBeGreaterThan(
        before.length / 2
      );
      expect(retired.length).toBeGreaterThan(0);
      expect(retired.every((p) => after.get(p.id)!.teamId === null && p.age + 1 >= 30)).toBe(true);
      const coachShape = (rows: Awaited<ReturnType<typeof roster>>) =>
        positionsByTeam(rows.filter((row) => row.teamId === 'team-gb'));
      expect(coachShape([...after.values()])).toEqual(coachShape(before));
      expect(
        before.some(
          (p) =>
            p.teamId !== null &&
            p.teamId !== 'team-gb' &&
            after.get(p.id)!.status !== 'retired' &&
            after.get(p.id)!.teamId !== p.teamId
        )
      ).toBe(true);
      expect(
        before.every(
          (p) =>
            after.get(p.id)!.contract ===
            (p.contract > 1 ? p.contract - 1 : after.get(p.id)!.contract)
        )
      ).toBe(true);

      expect(await db.select().from(games).where(eq(games.seasonId, next.seasonId))).toHaveLength(
        272
      );
      const [season] = await db.select().from(seasons).where(eq(seasons.id, next.seasonId));
      expect(season).toMatchObject({
        year: 2027,
        status: 'regular',
        currentWeek: 1,
        totalWeeks: 18,
      });
      const records = await db
        .select()
        .from(teamStats)
        .where(eq(teamStats.seasonId, next.seasonId));
      expect(records).toHaveLength(32);
      expect(records.every((r) => r.wins === 0 && r.losses === 0)).toBe(true);
      const changes = await db
        .select()
        .from(offseasonPlayerChanges)
        .where(eq(offseasonPlayerChanges.seasonId, next.seasonId));
      expect(changes).toHaveLength(before.length);
      expect(changes.filter((c) => c.retired && c.replacedBy !== null).length).toBe(
        retired.filter((p) => p.teamId !== null).length
      );
    },
    LONG
  );

  it(
    'leaves the other career and the base league as they were',
    async () => {
      const otherBefore = await roster(two.id);
      const baseBefore = await db
        .select({ id: players.id, age: players.age, rating: players.overallRating })
        .from(players)
        .where(isNull(players.careerId));

      await runOffseason(db, one.id, one.seasonId);

      expect(await roster(two.id)).toEqual(otherBefore);
      expect(
        await db
          .select({ id: players.id, age: players.age, rating: players.overallRating })
          .from(players)
          .where(isNull(players.careerId))
      ).toEqual(baseBefore);
    },
    LONG
  );

  it(
    'writes nothing when asked again, and in a handful of statements the first time',
    async () => {
      queries.reset();
      const first = await runOffseason(db, one.id, one.seasonId);
      expect(queries.count()).toBeLessThan(40);

      const rows = (await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, one.id)))
        .length;
      const again = await runOffseason(db, one.id, one.seasonId);
      expect(again).toMatchObject({ seasonId: first.seasonId, opened: false });
      expect(
        (await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, one.id))).length
      ).toBe(rows);
    },
    LONG
  );

  it(
    'refuses a season that is not over',
    async () => {
      await expect(runOffseason(db, two.id, two.seasonId)).rejects.toMatchObject({
        statusCode: 400,
      });
    },
    LONG
  );
});
