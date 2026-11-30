import { careerSeasonGoals } from '@endzone/database/schema/careerJob';
import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { games } from '@endzone/database/schema/games';
import { injuries } from '@endzone/database/schema/injuries';
import { offseasonPlayerChanges } from '@endzone/database/schema/offseasonPlayerChanges';
import { players } from '@endzone/database/schema/players';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { count, eq, isNull, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { runOffseason } from './runOffseason';
import { JOB_START } from '../../domains/job/jobThresholds/jobThresholds';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { employedOfferForTest } from '../../testing/employedOfferForTest';
import { hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';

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

describe('the offseason of one career', () => {
  it(
    'ages, rates and retires its players, replaces none, and opens the next year',
    async () => {
      const before = await roster(one.id);
      const next = await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });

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
      expect(after.size).toBe(before.length);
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
      expect(changes.every((c) => c.replacedBy === null)).toBe(true);
      expect(
        (await db.select({ n: count() }).from(players).where(eq(players.careerId, one.id)))[0]!.n
      ).toBe(0);
    },
    LONG
  );

  it(
    'writes the new year draft: a class, and an order of 224 picks',
    async () => {
      const next = await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });
      const [draft] = await db.select().from(drafts).where(eq(drafts.seasonId, next.seasonId));
      expect(draft).toMatchObject({ status: 'open', currentPick: 1, totalPicks: 224 });
      const picks = await db.select().from(draftPicks).where(eq(draftPicks.draftId, draft!.id));
      expect(picks).toHaveLength(224);
      expect(picks.every((pick) => pick.outcome === 'pending')).toBe(true);
      const prospects = await db
        .select()
        .from(draftProspects)
        .where(eq(draftProspects.draftId, draft!.id));
      expect(prospects.length).toBeGreaterThanOrEqual(250);
      expect(prospects.every((p) => !p.drafted)).toBe(true);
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

      await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });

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
      const first = await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });
      expect(queries.count()).toBeLessThan(40);

      const rows = (await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, one.id)))
        .length;
      const again = await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });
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
      await expect(
        runOffseason(db, two.id, two.seasonId, { coachRenewals: 'automatic' })
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    },
    LONG
  );

  describe('a career that took an offer from a team that fired its coach', () => {
    const careerTeam = async () =>
      (await db.select().from(careers).where(eq(careers.id, one.id)))[0]!.teamId;
    const goalsOf = (seasonId: string) =>
      db.select().from(careerSeasonGoals).where(eq(careerSeasonGoals.seasonId, seasonId));

    it(
      'starts the next season of a career already moved at the new-team trust',
      async () => {
        await employedOfferForTest(db, one.id, one.seasonId, {
          status: 'taken',
          movedAt: new Date().toISOString(),
        });
        await db.update(careers).set({ teamId: 'team-kc' }).where(eq(careers.id, one.id));

        const next = await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });

        expect(await careerTeam()).toBe('team-kc');
        expect(await goalsOf(next.seasonId)).toEqual([
          expect.objectContaining({ teamId: 'team-kc', startTrust: JOB_START.NEW_TEAM }),
        ]);
      },
      LONG
    );

    it(
      'keeps its team and writes no goal row when no offer was taken',
      async () => {
        await employedOfferForTest(db, one.id, one.seasonId, { status: 'expired' });

        const next = await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });

        expect(await careerTeam()).toBe('team-gb');
        expect(await goalsOf(next.seasonId)).toEqual([]);
      },
      LONG
    );
  });
});

describe('the offseason and injuries', () => {
  it(
    'heals every open injury of its career, a season-ending one included, and leaves another career',
    async () => {
      const ids = (await db.execute(
        sql`select id from players where career_id is null and team_id = 'team-gb' and position = 'WR' order by id limit 3`
      )) as unknown as { rows: Array<{ id: string }> };
      await hurtInWeek(db, one, 3, [
        injuryForTest(ids.rows[0]!.id, { weeks: 6 }),
        injuryForTest(ids.rows[1]!.id, { weeks: null, name: 'torn ACL' }),
      ]);
      await hurtInWeek(db, two, 3, [injuryForTest(ids.rows[2]!.id)]);

      await runOffseason(db, one.id, one.seasonId, { coachRenewals: 'automatic' });

      const rows = await db.select().from(injuries);
      expect(rows.filter((row) => row.careerId === one.id).map((row) => row.status)).toEqual([
        'healed',
        'healed',
      ]);
      expect(rows.find((row) => row.careerId === two.id)?.status).toBe('open');
    },
    LONG
  );
});
