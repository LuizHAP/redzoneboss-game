import { games } from '@endzone/database/schema/games';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { leagues, leagueWeekCloses } from '@endzone/database/schema/leagues';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeLeagueIfAllReady } from './closeLeagueIfAllReady';
import { closeLeagueWeek } from './closeLeagueWeek';
import { claimClose } from '../../repositories/leagues/leagueCloseRows';
import { accountForTest } from '../../testing/accountForTest';
import {
  completeWeeksForTest,
  leagueDepsForTest,
  startedLeagueForTest,
} from '../../testing/leagueForTest';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';

const A = '5c1a0000-0000-4000-8000-000000000fa1';
const B = '5c1a0000-0000-4000-8000-000000000fa2';
const NOW = new Date('2026-12-01T12:00:00Z');
const LATE = new Date(NOW.getTime() + 72 * 3_600_000);

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [A, B]) await accountForTest(db, id);
  world = await startedLeagueForTest(db, {
    ownerId: A,
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
    now: NOW,
  });
  await completeWeeksForTest(db, world.seasonId);
});

const currentWeek = async () =>
  (await db.select().from(seasons).where(eq(seasons.id, world.seasonId)))[0]!.currentWeek!;
const news = async (week: number) =>
  (
    await db
      .select()
      .from(leagueNews)
      .where(and(eq(leagueNews.seasonId, world.seasonId), eq(leagueNews.week, week)))
  ).length;

describe('closing one week from several triggers at once', () => {
  it('closes each week once, with the season at N + 1 and no week skipped', async () => {
    for (let week = 1; week <= 16; week += 1) {
      await db.execute(
        sql`update league_seats set ready_week = ${week} where league_id = ${world.leagueId}`
      );
      await db.execute(
        sql`update leagues set deadline_at = ${NOW.toISOString()} where id = ${world.leagueId}`
      );
      const deps = leagueDepsForTest(db);

      await Promise.all([
        closeLeagueIfAllReady(db, { leagueId: world.leagueId, now: LATE }, deps),
        closeLeagueWeek(db, { leagueId: world.leagueId, via: 'deadline', now: LATE }, deps),
        closeLeagueWeek(db, { leagueId: world.leagueId, via: 'deadline', now: LATE }, deps),
      ]);

      expect(await currentWeek()).toBe(week + 1);
      const rows = await db.select().from(leagueWeekCloses).where(eq(leagueWeekCloses.week, week));
      expect(rows, `week ${week}`).toHaveLength(1);
      const written = await news(week);
      await closeLeagueWeek(db, { leagueId: world.leagueId, via: 'deadline', now: LATE }, deps);
      expect(await news(week)).toBe(written);
    }
  }, 120_000);

  it('lets exactly one of 100 triples of claims win', async () => {
    for (let week = 1; week <= 100; week += 1) {
      const claim = () =>
        claimClose(db, {
          leagueId: world.leagueId,
          week,
          via: 'deadline',
          now: NOW,
          leaseSeconds: 120,
        });

      const results = await Promise.all([claim(), claim(), claim()]);

      expect(results.filter((result) => result.status === 'claimed')).toHaveLength(1);
    }
  }, 120_000);

  it('finishes a close killed after the season moved, without closing the week again', async () => {
    await claimClose(db, {
      leagueId: world.leagueId,
      week: 1,
      via: 'deadline',
      now: NOW,
      leaseSeconds: 120,
    });
    await advanceSeasonWeek(db, {
      seasonId: world.seasonId,
      week: 1,
      weekPlayer: leagueDepsForTest(db).weekPlayer,
      playRemaining: true,
    });
    expect(await currentWeek()).toBe(2);

    const result = await closeLeagueWeek(
      db,
      { leagueId: world.leagueId, via: 'deadline', now: LATE },
      leagueDepsForTest(db)
    );

    expect(result).toMatchObject({ status: 'closed', closes: [{ week: 1, nextWeek: 2 }] });
    expect(await currentWeek()).toBe(2);
    const [row] = await db.select().from(leagueWeekCloses);
    expect(row?.closedAt).not.toBeNull();
    const [league] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
    expect(new Date(league!.weekOpenedAt!).getTime()).toBe(LATE.getTime());
    expect((await db.select().from(games).where(eq(games.week, 2))).length).toBeGreaterThan(0);
  });

  it('re-claims an expired lease by one trigger, and a fresh lease is left alone', async () => {
    await claimClose(db, {
      leagueId: world.leagueId,
      week: 1,
      via: 'deadline',
      now: NOW,
      leaseSeconds: 120,
    });

    const fresh = await closeLeagueWeek(
      db,
      { leagueId: world.leagueId, via: 'deadline', now: new Date(NOW.getTime() + 30_000) },
      leagueDepsForTest(db)
    );
    expect(fresh.status).toBe('in_progress');
    expect(await currentWeek()).toBe(1);

    const results = await Promise.all([
      closeLeagueWeek(
        db,
        { leagueId: world.leagueId, via: 'deadline', now: LATE },
        leagueDepsForTest(db)
      ),
      closeLeagueWeek(
        db,
        { leagueId: world.leagueId, via: 'deadline', now: LATE },
        leagueDepsForTest(db)
      ),
    ]);

    expect(results.filter((result) => result.status === 'closed')).toHaveLength(1);
    expect(await currentWeek()).toBe(2);
  });

  it('finishes the bookkeeping of the final week after the season completed', async () => {
    await closeThroughTheSuperBowlWeek();
    const final = await currentWeek();
    await claimClose(db, {
      leagueId: world.leagueId,
      week: final,
      via: 'owner',
      now: NOW,
      leaseSeconds: 120,
    });
    await advanceSeasonWeek(db, {
      seasonId: world.seasonId,
      week: final,
      weekPlayer: leagueDepsForTest(db).weekPlayer,
      playRemaining: true,
    });
    await db.execute(sql`update seasons set current_week = ${final} where id = ${world.seasonId}`);
    expect((await db.select().from(seasons).where(eq(seasons.id, world.seasonId)))[0]?.status).toBe(
      'completed'
    );

    const result = await closeLeagueWeek(
      db,
      { leagueId: world.leagueId, via: 'owner', now: LATE },
      leagueDepsForTest(db)
    );

    expect(result).toMatchObject({ status: 'closed', closes: [{ week: final, completed: true }] });
    const [league] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
    expect(league).toMatchObject({ status: 'complete', deadlineAt: null });
    const [row] = await db.select().from(leagueWeekCloses).where(eq(leagueWeekCloses.week, final));
    expect(row?.closedAt).not.toBeNull();
  }, 120_000);

  it('keeps the recap of a week whose bookkeeping failed, and finishes it in one step', async () => {
    await db.execute(
      sql`update games set status = 'scheduled', home_score = 0, away_score = 0
          where season_id = ${world.seasonId} and week = 1
            and (home_team_id = 'team-kc' or away_team_id = 'team-kc')`
    );
    await db.execute(sql`update league_seats set ready_week = 1 where user_id = ${A}`);
    await db.execute(sql`update leagues set time_zone = 'Mars/Base' where id = ${world.leagueId}`);

    await expect(
      closeLeagueWeek(
        db,
        { leagueId: world.leagueId, via: 'owner', now: LATE },
        leagueDepsForTest(db)
      )
    ).rejects.toThrow();

    expect(await currentWeek()).toBe(2);
    const [open] = await db.select().from(leagueWeekCloses);
    expect(open?.closedAt).toBeNull();
    const [stale] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
    expect(new Date(stale!.deadlineAt!).getTime()).toBeLessThan(LATE.getTime());

    await db.execute(sql`update leagues set time_zone = 'UTC' where id = ${world.leagueId}`);
    const result = await closeLeagueWeek(
      db,
      { leagueId: world.leagueId, via: 'deadline', now: new Date(LATE.getTime() + 300_000) },
      leagueDepsForTest(db)
    );

    expect(result).toMatchObject({
      status: 'closed',
      closes: [{ week: 1, humans: 2, humansReady: 1, aiTeamIds: ['team-kc'] }],
    });
    expect(await currentWeek()).toBe(2);
    const [after] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
    expect(new Date(after!.deadlineAt!).getTime()).toBeGreaterThan(LATE.getTime());
  });

  // Straight through the season pipeline: closing through the league would chain the playoff weeks
  // of humans who are out of them.
  async function closeThroughTheSuperBowlWeek() {
    for (let step = 0; step < 30; step += 1) {
      const rows = (await db.execute(
        sql`select 1 from games where season_id = ${world.seasonId}
            and week = (select current_week from seasons where id = ${world.seasonId})
            and playoff_round = 'super_bowl'`
      )) as unknown as { rows: unknown[] };
      if (rows.rows.length > 0) return;
      await advanceSeasonWeek(db, {
        seasonId: world.seasonId,
        week: await currentWeek(),
        weekPlayer: leagueDepsForTest(db).weekPlayer,
        playRemaining: true,
      });
    }
    throw new Error('the Super Bowl week was never reached');
  }
});
