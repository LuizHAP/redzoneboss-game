import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeLeagueWeek } from './closeLeagueWeek';
import { loadLeagueWeek } from './loadLeagueWeek';
import { accountForTest } from '../../testing/accountForTest';
import {
  completeWeeksForTest,
  leagueDepsForTest,
  startedLeagueForTest,
} from '../../testing/leagueForTest';
import { rowsForTest } from '../../testing/rowsForTest';

const A = '5c1a0000-0000-4000-8000-000000001aa1';
const B = '5c1a0000-0000-4000-8000-000000001aa2';
const NOW = new Date('2026-12-01T12:00:00Z');

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [A, B]) await accountForTest(db, id);
  await db.update(users).set({ username: 'ana_blitz' }).where(eq(users.id, A));
  await db.update(users).set({ username: 'bia_punt' }).where(eq(users.id, B));
  world = await startedLeagueForTest(db, {
    ownerId: A,
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
    now: NOW,
  });
});

const read = (userId: string, now = NOW) =>
  loadLeagueWeek(db, { userId, leagueId: world.leagueId }, now);

describe('loadLeagueWeek', () => {
  it('shows two members the same seats and flags, row for row', async () => {
    await db.execute(sql`update league_seats set ready_week = 1 where user_id = ${A}`);

    const [forA, forB] = await Promise.all([read(A), read(B)]);

    const strip = (view: typeof forA) => view!.seats.map(({ you: _you, ...seat }) => seat);
    expect(strip(forA)).toEqual(strip(forB));
    expect(strip(forA)).toEqual([
      { username: 'ana_blitz', teamId: 'team-gb', ready: true, outOfPlayoffs: false },
      { username: 'bia_punt', teamId: 'team-kc', ready: false, outOfPlayoffs: false },
    ]);
    expect(forA?.seats.map((seat) => seat.you)).toEqual([true, false]);
    expect(forB?.seats.map((seat) => seat.you)).toEqual([false, true]);
    expect(forA).toMatchObject({ week: 1, closing: false, lastClose: null, champion: null });
  });

  it.each([
    ['scheduled', 'unplayed'],
    ['in_progress', 'inProgress'],
    ['completed', 'final'],
  ] as const)('reads the own game as %s for %s', async (status, expected) => {
    await db.execute(
      sql`update games set status = ${status} where season_id = ${world.seasonId} and week = 1
          and (home_team_id = 'team-gb' or away_team_id = 'team-gb')`
    );

    expect((await read(A))?.own).toMatchObject({ teamId: 'team-gb', gameState: expected });
  });

  it('reads a week with no game as a bye', async () => {
    await db.execute(sql`update seasons set current_week = 17 where id = ${world.seasonId}`);

    expect((await read(A))?.own.gameState).toBe('bye');
  });

  it('says whether the own game is against another human', async () => {
    const [game] = await rowsForTest<{ home: string; away: string }>(
      db,
      sql`select home_team_id as home, away_team_id as away from games
          where season_id = ${world.seasonId} and week = 1 limit 1`
    );
    await db.execute(sql`update league_seats set team_id = ${game!.home} where user_id = ${A}`);
    await db.execute(sql`update league_seats set team_id = ${game!.away} where user_id = ${B}`);

    expect((await read(A))?.own.againstHuman).toBe(true);
  });

  it('is closing past the deadline', async () => {
    const view = await read(A, new Date(NOW.getTime() + 72 * 3_600_000));

    expect(view?.closing).toBe(true);
    expect(view?.deadlineAt).not.toBeNull();
  });

  it('carries the last close with its way and the clubs the AI played for', async () => {
    await completeWeeksForTest(db, world.seasonId);
    await db.execute(
      sql`update games set status = 'scheduled', home_score = 0, away_score = 0
          where season_id = ${world.seasonId} and week = 1
            and (home_team_id = 'team-kc' or away_team_id = 'team-kc')`
    );
    await db.execute(sql`update league_seats set ready_week = 1 where user_id = ${A}`);
    await closeLeagueWeek(
      db,
      { leagueId: world.leagueId, via: 'owner', now: new Date(NOW.getTime() + 3_600_000) },
      leagueDepsForTest(db)
    );

    expect((await read(B))?.lastClose).toMatchObject({
      week: 1,
      via: 'owner',
      aiTeamIds: ['team-kc'],
    });
  });

  it('carries no email and no user id, and nothing for a non-seat', async () => {
    const view = await read(A);

    expect(JSON.stringify(view)).not.toContain('@');
    expect(JSON.stringify(view)).not.toContain(A);
    expect(JSON.stringify(view)).not.toContain(B);
    expect(
      await loadLeagueWeek(db, {
        userId: '5c1a0000-0000-4000-8000-00000000ffff',
        leagueId: world.leagueId,
      })
    ).toBeNull();
  });
});
