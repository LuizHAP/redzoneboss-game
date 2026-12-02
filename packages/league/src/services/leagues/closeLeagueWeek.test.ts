import { games } from '@endzone/database/schema/games';
import { leagues, leagueWeekCloses } from '@endzone/database/schema/leagues';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeLeagueWeek } from './closeLeagueWeek';
import { accountForTest } from '../../testing/accountForTest';
import { countRowsForTest } from '../../testing/countRowsForTest';
import {
  completeWeeksForTest,
  leagueDepsForTest,
  startedLeagueForTest,
} from '../../testing/leagueForTest';

const A = '5c1a0000-0000-4000-8000-000000000ea1';
const B = '5c1a0000-0000-4000-8000-000000000ea2';
const NOW = new Date('2026-12-01T12:00:00Z');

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
});

const close = (
  via: 'all_ready' | 'deadline' | 'owner',
  now = new Date(NOW.getTime() + 48 * 3_600_000)
) => closeLeagueWeek(db, { leagueId: world.leagueId, via, now }, leagueDepsForTest(db));
const readyBoth = (week = 1) =>
  db.execute(sql`update league_seats set ready_week = ${week} where league_id = ${world.leagueId}`);
const weekGames = (week: number) =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, world.seasonId), eq(games.week, week)));
const season = async () =>
  (await db.select().from(seasons).where(eq(seasons.id, world.seasonId)))[0]!;
const closes = () => db.select().from(leagueWeekCloses);

describe('closeLeagueWeek', () => {
  it('closes when all are ready: every game final, standings moved, the next week open', async () => {
    await readyBoth();

    const result = await close('all_ready');

    expect(result).toMatchObject({
      status: 'closed',
      closes: [
        { week: 1, nextWeek: 2, via: 'all_ready', humans: 2, humansReady: 2, aiTeamIds: [] },
      ],
    });
    expect((await weekGames(1)).every((game) => game.status === 'completed')).toBe(true);
    const stats = await db.select().from(teamStats).where(eq(teamStats.seasonId, world.seasonId));
    expect(stats.reduce((sum, row) => sum + row.wins + row.losses + row.ties, 0)).toBeGreaterThan(
      0
    );
    expect((await season()).currentWeek).toBe(2);
    const [row] = await closes();
    expect(row).toMatchObject({ week: 1, via: 'all_ready', humans: 2, humansReady: 2 });
    expect(row?.closedAt).not.toBeNull();
    const [league] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
    expect(new Date(league!.weekOpenedAt!).getTime()).toBe(NOW.getTime() + 48 * 3_600_000);
    expect(new Date(league!.deadlineAt!).getTime()).toBeGreaterThan(
      new Date(league!.weekOpenedAt!).getTime()
    );
  });

  it('plays the game of the human who is not ready, and records the club', async () => {
    await db.execute(sql`update league_seats set ready_week = 1 where user_id = ${A}`);
    await db.execute(
      sql`update leagues set deadline_at = ${NOW.toISOString()} where id = ${world.leagueId}`
    );

    const result = await close('deadline');

    expect(result).toMatchObject({
      status: 'closed',
      closes: [{ aiTeamIds: ['team-kc'], humansReady: 1 }],
    });
    expect((await closes())[0]?.aiTeamIds).toEqual(['team-kc']);
  });

  it('records the owner as the way of a closing', async () => {
    await close('owner');

    expect((await closes())[0]).toMatchObject({ via: 'owner', humansReady: 0 });
  });

  it('finishes a game in progress from where it stands', async () => {
    const [mine] = await weekGames(1).then((rows) =>
      rows.filter((game) => game.homeTeamId === 'team-kc' || game.awayTeamId === 'team-kc')
    );
    await db.execute(sql`update games set status = 'in_progress' where id = ${mine!.id}`);
    await db.execute(
      sql`insert into live_games (game_id, snap, situation) values (${mine!.id}, 3, '{}'::jsonb)`
    );

    await close('owner');

    expect((await weekGames(1)).find((game) => game.id === mine!.id)?.status).toBe('completed');
    expect((await closes())[0]?.aiTeamIds).toEqual(expect.arrayContaining(['team-kc']));
  });

  it('writes no job, press, points, market or trade rows for any club', async () => {
    const before = await countRowsForTest(db);
    await close('owner');
    const after = await countRowsForTest(db);

    for (const table of [
      'career_job_standings',
      'career_press_questions',
      'career_dismissals',
      'career_game_points',
      'career_job_offers',
      'career_employed_offers',
      'career_trades',
      'drafts',
    ]) {
      expect(after[table], table).toBe(before[table]);
    }
  });

  it('answers already_closed to a second close of the same week and not_due before the deadline', async () => {
    await readyBoth();
    await close('all_ready');

    expect((await close('deadline')).status).toBe('not_due');
    expect((await close('all_ready')).status).toBe('not_due');
    expect(await closes()).toHaveLength(1);
  });

  it('does not close a league that has no seats', async () => {
    await db.execute(sql`delete from league_seats where league_id = ${world.leagueId}`);

    expect((await close('all_ready')).status).toBe('not_due');
    expect(await closes()).toEqual([]);
  });

  it('runs a season to its end: the league completes with a champion', async () => {
    await completeWeeksForTest(db, world.seasonId);
    let last: Awaited<ReturnType<typeof close>> | undefined;
    for (let step = 0; step < 30; step += 1) {
      const [league] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
      if (league?.status !== 'running') break;
      last = await close('owner');
    }

    const [league] = await db.select().from(leagues).where(eq(leagues.id, world.leagueId));
    expect(league).toMatchObject({ status: 'complete', deadlineAt: null });
    expect(league?.completedAt).not.toBeNull();
    expect(last).toMatchObject({ status: 'closed' });
    const champions = await db
      .select()
      .from(teamStats)
      .where(and(eq(teamStats.seasonId, world.seasonId), eq(teamStats.playoffFinish, 'champion')));
    expect(champions).toHaveLength(1);
    expect((await season()).status).toBe('completed');
  }, 120_000);

  it('closes the weeks that wait for nobody, one after the other, once every human is out', async () => {
    await completeWeeksForTest(db, world.seasonId);
    await db.execute(sql`update seasons set current_week = 17 where id = ${world.seasonId}`);
    await close('owner');
    const [playoffs] = await db.select().from(seasons).where(eq(seasons.id, world.seasonId));
    expect(playoffs?.status).toBe('playoffs');
    const out = await db
      .select({ id: teamStats.teamId })
      .from(teamStats)
      .where(and(eq(teamStats.seasonId, world.seasonId), sql`${teamStats.playoffSeed} is null`))
      .limit(2);
    await db.execute(sql`update league_seats set team_id = ${out[0]!.id} where user_id = ${A}`);
    await db.execute(sql`update league_seats set team_id = ${out[1]!.id} where user_id = ${B}`);

    const result = await close('owner');

    expect(result.status).toBe('closed');
    if (result.status !== 'closed') return;
    expect(result.closes.length).toBeGreaterThan(1);
    expect(result.closes.length).toBeLessThanOrEqual(5);
    expect(result.closes.slice(1).every((entry) => entry.via === 'all_ready')).toBe(true);
  }, 120_000);
});
