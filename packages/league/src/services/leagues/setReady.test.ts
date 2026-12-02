import { games } from '@endzone/database/schema/games';
import { leagueSeats, leagueWeekCloses } from '@endzone/database/schema/leagues';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, or, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { setReady } from './setReady';
import { accountForTest } from '../../testing/accountForTest';
import { leagueDepsForTest, startedLeagueForTest } from '../../testing/leagueForTest';

const A = '5c1a0000-0000-4000-8000-000000000da1';
const B = '5c1a0000-0000-4000-8000-000000000da2';
const NO_CLUB = '5c1a0000-0000-4000-8000-000000000da3';

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [A, B, NO_CLUB]) await accountForTest(db, id);
  world = await startedLeagueForTest(db, {
    ownerId: A,
    memberIds: [NO_CLUB],
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
  });
});

const press = (
  userId: string,
  patch: { ready?: boolean; confirmPlay?: boolean; week?: number } = {}
) =>
  setReady(
    db,
    { userId, groupId: world.groupId, week: 1, ready: true, confirmPlay: false, ...patch },
    leagueDepsForTest(db)
  );
const seatOf = async (userId: string) =>
  (await db.select().from(leagueSeats).where(eq(leagueSeats.userId, userId)))[0]!;
const gameOf = async (team: string, week = 1) =>
  (
    await db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, world.seasonId),
          eq(games.week, week),
          or(eq(games.homeTeamId, team), eq(games.awayTeamId, team))
        )
      )
  )[0]!;

describe('setReady', () => {
  it('asks for the confirmation, and changes nothing, when the own game is unplayed', async () => {
    expect(await press(A)).toEqual({ status: 'needs_confirmation', againstHuman: false });

    expect((await seatOf(A)).readyWeek).toBeNull();
    expect((await gameOf('team-gb')).status).toBe('scheduled');
  });

  it('has the AI play the own game with the confirmation, stores its score and sets the flag', async () => {
    const result = await press(A, { confirmPlay: true });

    expect(result).toMatchObject({ status: 'set', ready: true, gamePlayed: false, closed: null });
    const game = await gameOf('team-gb');
    expect(game.status).toBe('completed');
    expect(game.homeScore + game.awayScore).toBeGreaterThan(0);
    expect((await seatOf(A)).readyWeek).toBe(1);
  });

  it('sets the flag with no question once the own game is final, and "Desfazer" clears it', async () => {
    await db.execute(
      sql`update games set status = 'completed', home_score = 20, away_score = 10 where id = ${(await gameOf('team-gb')).id}`
    );

    expect(await press(A)).toMatchObject({ status: 'set', ready: true, gamePlayed: true });
    expect((await seatOf(A)).readyWeek).toBe(1);
    expect(await press(A, { ready: false })).toMatchObject({ status: 'set', ready: false });
    expect((await seatOf(A)).readyWeek).toBeNull();
  });

  it('does not close the week while another human waits', async () => {
    await press(A, { confirmPlay: true });

    const [season] = await db.select().from(seasons).where(eq(seasons.id, world.seasonId));
    expect(season?.currentWeek).toBe(1);
    expect(await db.select().from(leagueWeekCloses)).toEqual([]);
  });

  it('closes the week at once with the last "Pronto"', async () => {
    await press(A, { confirmPlay: true });

    const last = await press(B, { confirmPlay: true });

    expect(last).toMatchObject({ status: 'set', closed: { status: 'closed' } });
    const [season] = await db.select().from(seasons).where(eq(seasons.id, world.seasonId));
    expect(season?.currentWeek).toBe(2);
    const [close] = await db.select().from(leagueWeekCloses);
    expect(close).toMatchObject({ week: 1, via: 'all_ready', humans: 2, humansReady: 2 });
  });

  it('has the AI play a game between two humans for both (the confirmation says so)', async () => {
    const game = await gameOf('team-gb');
    await db.execute(
      sql`update league_seats set team_id = ${game.homeTeamId} where user_id = ${A}`
    );
    await db.execute(
      sql`update league_seats set team_id = ${game.awayTeamId} where user_id = ${B}`
    );

    expect(await press(A)).toEqual({ status: 'needs_confirmation', againstHuman: true });
    await press(A, { confirmPlay: true });

    expect((await db.select().from(games).where(eq(games.id, game.id)))[0]?.status).toBe(
      'completed'
    );
  });

  it('lets a club on a bye press "Pronto" with no game to play', async () => {
    const byeWeek = await findByeWeek('team-gb');
    await db.execute(
      sql`update seasons set current_week = ${byeWeek} where id = ${world.seasonId}`
    );

    expect(await press(A, { week: byeWeek })).toMatchObject({ status: 'set', gamePlayed: true });
    expect((await seatOf(A)).readyWeek).toBe(byeWeek);
  });

  it('answers week_closed for a stale week and changes nothing', async () => {
    expect(await press(A, { week: 2, confirmPlay: true })).toEqual({
      status: 'refused',
      reason: 'week_closed',
    });
    expect((await seatOf(A)).readyWeek).toBeNull();
  });

  it('refuses a member with no club and a non-member', async () => {
    expect(await press(NO_CLUB)).toEqual({ status: 'refused', reason: 'not_seated' });
    expect(
      await setReady(
        db,
        {
          userId: NO_CLUB,
          groupId: '5c1a0000-0000-4000-8000-00000000ffff',
          week: 1,
          ready: true,
          confirmPlay: true,
        },
        leagueDepsForTest(db)
      )
    ).toEqual({ status: 'refused', reason: 'not_found' });
  });

  async function findByeWeek(team: string): Promise<number> {
    for (let week = 2; week <= 17; week += 1) {
      const rows = await db
        .select({ id: games.id })
        .from(games)
        .where(
          and(
            eq(games.seasonId, world.seasonId),
            eq(games.week, week),
            or(eq(games.homeTeamId, team), eq(games.awayTeamId, team))
          )
        );
      if (rows.length === 0) return week;
    }
    throw new Error('no bye week');
  }
});
