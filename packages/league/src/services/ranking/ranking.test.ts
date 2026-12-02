import { admins } from '@endzone/database/schema/admins';
import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadRankingBoards } from './loadRankingBoards';
import { recordWeekPoints } from './recordWeekPoints';
import { setRankingVisibility } from './setRankingVisibility';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function coach(teamId: string) {
  const career = await careerSeasonForTest(db, teamId);
  const [row] = await db.select().from(careers).where(eq(careers.id, career.id));
  return { ...career, userId: row!.userId!, teamId };
}

async function result(seasonId: string, teamId: string, week: number, own: number, other: number) {
  const mine = and(eq(games.seasonId, seasonId), eq(games.week, week));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: own, awayScore: other })
    .where(and(mine, eq(games.homeTeamId, teamId)));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: other, awayScore: own })
    .where(and(mine, eq(games.awayTeamId, teamId)));
}

async function weekWithGame(seasonId: string, teamId: string): Promise<number> {
  const [game] = await db
    .select({ week: games.week })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        lte(games.week, 16),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .orderBy(games.week)
    .limit(1);
  return game!.week;
}

const pointsRows = () => db.select().from(careerGamePoints);

describe('recordWeekPoints', () => {
  it('stores the points of the career team game once, and a repeat adds nothing', async () => {
    const gb = await coach('team-gb');
    const week = await weekWithGame(gb.seasonId, 'team-gb');
    await result(gb.seasonId, 'team-gb', week, 30, 10);

    const first = await recordWeekPoints(db, gb.seasonId, week);
    const second = await recordWeekPoints(db, gb.seasonId, week);

    expect(first.points).toBeGreaterThanOrEqual(10);
    expect(second.points).toBe(first.points);
    const rows = await pointsRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      careerId: gb.id,
      teamId: 'team-gb',
      playoff: false,
      multiplier: 1,
    });
  });

  it('gives a loss no points and a week without a game of the team no row', async () => {
    const gb = await coach('team-gb');
    const week = await weekWithGame(gb.seasonId, 'team-gb');
    await result(gb.seasonId, 'team-gb', week, 3, 30);

    expect((await recordWeekPoints(db, gb.seasonId, week)).points).toBe(0);
    expect((await recordWeekPoints(db, gb.seasonId, 99)).points).toBeNull();
  });

  it('doubles a playoff game', async () => {
    const gb = await coach('team-gb');
    const week = await weekWithGame(gb.seasonId, 'team-gb');
    await result(gb.seasonId, 'team-gb', week, 30, 10);
    await recordWeekPoints(db, gb.seasonId, week);
    const [regular] = await pointsRows();
    await db.delete(careerGamePoints);
    await db
      .update(games)
      .set({ playoffRound: 'wild_card' })
      .where(and(eq(games.seasonId, gb.seasonId), eq(games.week, week)));

    await recordWeekPoints(db, gb.seasonId, week);

    const [playoff] = await pointsRows();
    expect(playoff).toMatchObject({ playoff: true, multiplier: 2 });
    expect(playoff!.points).toBe(regular!.points * 2);
  });
});

describe('loadRankingBoards', () => {
  async function twoCoaches() {
    const gb = await coach('team-gb');
    const kc = await coach('team-kc');
    const gbWeek = await weekWithGame(gb.seasonId, 'team-gb');
    const kcWeek = await weekWithGame(kc.seasonId, 'team-kc');
    await result(gb.seasonId, 'team-gb', gbWeek, 40, 3);
    await result(kc.seasonId, 'team-kc', kcWeek, 20, 17);
    await recordWeekPoints(db, gb.seasonId, gbWeek);
    await recordWeekPoints(db, kc.seasonId, kcWeek);
    return { gb, kc };
  }

  it('lists the coaches of the week by points, with their team', async () => {
    const { gb, kc } = await twoCoaches();

    const page = await loadRankingBoards(db, null);

    expect(page.me).toBeNull();
    expect(page.boards.week.rows).toHaveLength(2);
    const ids = page.boards.week.rows.map((row) => row.userId);
    expect(new Set(ids)).toEqual(new Set([gb.userId, kc.userId]));
    expect(page.boards.week.rows[0]!.points).toBeGreaterThanOrEqual(
      page.boards.week.rows[1]!.points
    );
    expect(page.boards.week.rows.every((row) => row.team !== null && row.username.length > 0)).toBe(
      true
    );
    expect(page.boards.career.rows).toHaveLength(2);
    expect(page.boards.season.rows).toHaveLength(2);
  });

  it('counts only the games of this calendar week on the week board', async () => {
    const { gb } = await twoCoaches();
    await db
      .update(careerGamePoints)
      .set({ recordedAt: '2020-01-01T10:00:00.000Z' })
      .where(eq(careerGamePoints.userId, gb.userId));

    const page = await loadRankingBoards(db, null);

    expect(page.boards.week.rows.map((row) => row.userId)).not.toContain(gb.userId);
    expect(page.boards.career.rows.map((row) => row.userId)).toContain(gb.userId);
  });

  it('leaves out a coach who left the ranking and brings them back with their points', async () => {
    const { gb } = await twoCoaches();
    const before = (await loadRankingBoards(db, null)).boards.career.rows.find(
      (row) => row.userId === gb.userId
    )!;

    await setRankingVisibility(db, gb.userId, false);
    const hidden = await loadRankingBoards(db, null);
    await setRankingVisibility(db, gb.userId, true);
    const back = await loadRankingBoards(db, null);

    expect(hidden.boards.career.rows.map((row) => row.userId)).not.toContain(gb.userId);
    expect(hidden.boards.week.rows).toHaveLength(1);
    expect(back.boards.career.rows.find((row) => row.userId === gb.userId)?.points).toBe(
      before.points
    );
  });

  it('leaves out an admin whatever the switch says', async () => {
    const { gb } = await twoCoaches();
    await db.insert(admins).values({ userId: gb.userId });

    const page = await loadRankingBoards(db, null);

    expect(page.boards.week.rows.map((row) => row.userId)).not.toContain(gb.userId);
  });

  it('gives a signed-in coach their own row on each board', async () => {
    const { kc } = await twoCoaches();

    const page = await loadRankingBoards(db, kc.userId);

    expect(page.me?.week?.userId).toBe(kc.userId);
    expect(page.me?.career?.points).toBeGreaterThan(0);
    expect((await loadRankingBoards(db, 'nobody')).me?.week).toBeNull();
  });
});
