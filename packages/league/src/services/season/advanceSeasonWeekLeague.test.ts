import { games, plays } from '@endzone/database/schema/games';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, lte, notInArray, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { accountForTest } from '../../testing/accountForTest';
import { countRowsForTest } from '../../testing/countRowsForTest';
import { startedLeagueForTest } from '../../testing/leagueForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';

const A = '5c1a0000-0000-4000-8000-000000000bb1';
const B = '5c1a0000-0000-4000-8000-000000000bb2';

const ONE_COACH_TABLES = [
  'career_dismissals',
  'career_employed_offers',
  'career_game_points',
  'career_job_offers',
  'career_job_standings',
  'career_press_questions',
  'career_trades',
  'coach_firings',
  'draft_picks',
  'drafts',
];

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, A);
  await accountForTest(db, B);
  world = await startedLeagueForTest(db, {
    ownerId: A,
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
  });
});

async function seatHumansOn(home: string, away: string) {
  const [spare, other] = (
    await db
      .select({ id: teams.id })
      .from(teams)
      .where(notInArray(teams.id, [home, away]))
      .limit(2)
  ).map((team) => team.id);
  await db.execute(sql`update league_seats set team_id = ${spare!} where user_id = ${A}`);
  await db.execute(sql`update league_seats set team_id = ${other!} where user_id = ${B}`);
  await db.execute(sql`update league_seats set team_id = ${home} where user_id = ${A}`);
  await db.execute(sql`update league_seats set team_id = ${away} where user_id = ${B}`);
}

const weekGames = (week: number) =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, world.seasonId), eq(games.week, week)));

describe('advancing a league world', () => {
  it('plays every scheduled game of the week, writes no one-coach rows and keeps the humans plays', async () => {
    const before = await countRowsForTest(db);

    const advanced = await advanceSeasonWeek(db, {
      seasonId: world.seasonId,
      week: 1,
      weekPlayer: weekPlayerForTest(db),
      playRemaining: true,
    });

    expect(advanced).toMatchObject({ currentWeek: 2, dismissal: null, pressExpired: null });
    const week = await weekGames(1);
    expect(week.length).toBeGreaterThan(0);
    expect(week.every((game) => game.status === 'completed')).toBe(true);
    const after = await countRowsForTest(db);
    for (const table of ONE_COACH_TABLES) expect(after[table], table).toBe(before[table]);

    const humanGames = week.filter((game) =>
      ['team-gb', 'team-kc'].some((id) => game.homeTeamId === id || game.awayTeamId === id)
    );
    const otherGames = week.filter((game) => !humanGames.includes(game));
    const playsOf = async (ids: string[]) =>
      (await db.select().from(plays).where(inArray(plays.gameId, ids))).length;
    expect(await playsOf(humanGames.map((game) => game.id))).toBeGreaterThan(0);
    expect(await playsOf(otherGames.map((game) => game.id))).toBe(0);
  });

  it('writes the week news for the league and not for one club', async () => {
    await advanceSeasonWeek(db, {
      seasonId: world.seasonId,
      week: 1,
      weekPlayer: weekPlayerForTest(db),
      playRemaining: true,
    });

    const rows = (await db.execute(
      sql`select count(*)::int as total from league_news where season_id = ${world.seasonId}`
    )) as unknown as { rows: { total: number }[] };
    expect(rows.rows[0]!.total).toBeGreaterThan(0);
  });

  it('closes a playoff week with a human game unplayed when the AI plays the rest', async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 24, awayScore: 17 })
      .where(and(eq(games.seasonId, world.seasonId), lte(games.week, 16)));
    await advanceSeasonWeek(db, { seasonId: world.seasonId, week: 17 });
    const [round] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, world.seasonId), eq(games.week, 18)));
    await seatHumansOn(round!.homeTeamId, round!.awayTeamId);

    await advanceSeasonWeek(db, {
      seasonId: world.seasonId,
      week: 18,
      weekPlayer: weekPlayerForTest(db),
      playRemaining: true,
    });

    expect((await weekGames(18)).every((game) => game.status === 'completed')).toBe(true);
  });

  it('refuses the same close for a solo career with its own game unplayed', async () => {
    const { careerSeasonForTest } = await import('../../testing/careerSeasonForTest');
    const solo = await careerSeasonForTest(db, 'team-sf');
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 24, awayScore: 17 })
      .where(and(eq(games.seasonId, solo.seasonId), lte(games.week, 16)));
    await advanceSeasonWeek(db, { seasonId: solo.seasonId, week: 17 });
    const [round] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, solo.seasonId), eq(games.week, 18)));
    expect(round).toBeDefined();
    await db.execute(sql`update careers set team_id = ${round!.homeTeamId} where id = ${solo.id}`);

    await expect(
      advanceSeasonWeek(db, {
        seasonId: solo.seasonId,
        week: 18,
        weekPlayer: weekPlayerForTest(db),
        playRemaining: true,
      })
    ).rejects.toThrow(/has not played its game/);
  });
});
