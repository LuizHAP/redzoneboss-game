import { leagueSeats } from '@endzone/database/schema/leagues';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { takeClub } from './takeClub';
import type { TakeClubInput } from './types';
import { humansWaiting } from '../../domains/leagues/humansWaiting/humansWaiting';
import { selectSeats } from '../../repositories/leagues/leagueSeatRows';
import { accountForTest } from '../../testing/accountForTest';
import { leagueForTest, startedLeagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000009a1';
const ANN = '5c1a0000-0000-4000-8000-0000000009a2';
const BOB = '5c1a0000-0000-4000-8000-0000000009a3';
const STRANGER = '5c1a0000-0000-4000-8000-0000000009a4';

let db: Database;
let groupId: string;
let leagueId: string;

const take = (patch: Partial<TakeClubInput> & { userId: string }) =>
  takeClub(db, { groupId, teamId: 'team-kc', admin: false, usernameChosen: true, ...patch });

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [OWNER, ANN, BOB, STRANGER]) await accountForTest(db, id);
  ({ groupId, leagueId } = await leagueForTest(db, {
    ownerId: OWNER,
    memberIds: [ANN, BOB],
    seats: [{ userId: OWNER, teamId: 'team-gb' }],
  }));
});

describe('takeClub', () => {
  it('seats a member on a free club, and the league is the world they play', async () => {
    expect(await take({ userId: ANN })).toMatchObject({
      status: 'taken',
      humans: 2,
      afterStart: false,
    });

    const [seat] = await db.select().from(leagueSeats).where(eq(leagueSeats.userId, ANN));
    expect(seat).toMatchObject({ teamId: 'team-kc', playing: true, readyWeek: null });
  });

  it('refuses a taken club', async () => {
    expect(await take({ userId: ANN, teamId: 'team-gb' })).toEqual({
      status: 'refused',
      reason: 'club_taken',
    });
  });

  it('leaves exactly one holder when two members take one club at once', async () => {
    const results = await Promise.all([take({ userId: ANN }), take({ userId: BOB })]);

    expect(results.map((result) => result.status).sort()).toEqual(['refused', 'taken']);
    const seats = await selectSeats(db, leagueId);
    expect(seats.filter((seat) => seat.teamId === 'team-kc')).toHaveLength(1);
  });

  it('refuses a club that does not exist', async () => {
    expect(await take({ userId: ANN, teamId: 'team-nowhere' })).toEqual({
      status: 'refused',
      reason: 'unknown_club',
    });
    expect(await selectSeats(db, leagueId)).toHaveLength(1);
  });

  it('refuses a member who already holds a club', async () => {
    await take({ userId: ANN });

    expect(await take({ userId: ANN, teamId: 'team-sf' })).toEqual({
      status: 'refused',
      reason: 'already_seated',
    });
  });

  it('answers not_found for a non-member', async () => {
    expect(await take({ userId: STRANGER })).toEqual({ status: 'refused', reason: 'not_found' });
  });

  it('answers not_found for a plain group', async () => {
    const plain = await leagueForTest(db, { ownerId: STRANGER });
    await db.execute(sql`delete from leagues where id = ${plain.leagueId}`);

    expect(await take({ userId: STRANGER, groupId: plain.groupId })).toEqual({
      status: 'refused',
      reason: 'not_found',
    });
  });

  it('refuses an admin and an account with no chosen username', async () => {
    expect(await take({ userId: ANN, admin: true })).toEqual({
      status: 'refused',
      reason: 'admin_account',
    });
    expect(await take({ userId: ANN, usernameChosen: false })).toEqual({
      status: 'refused',
      reason: 'username_not_chosen',
    });
    expect(await selectSeats(db, leagueId)).toHaveLength(1);
  });

  it('gives a late joiner the club as it stands after the start', async () => {
    await db.execute(sql`delete from leagues where id = ${leagueId}`);
    const world = await startedLeagueForTest(db, {
      ownerId: OWNER,
      memberIds: [ANN],
      seats: [
        { userId: OWNER, teamId: 'team-gb' },
        { userId: BOB, teamId: 'team-sf' },
      ],
    });
    const before = await db.execute(
      (await import('drizzle-orm'))
        .sql`select * from team_stats where season_id = ${world.seasonId} and team_id = 'team-kc'`
    );

    const result = await takeClub(db, {
      userId: ANN,
      groupId: world.groupId,
      teamId: 'team-kc',
      admin: false,
      usernameChosen: true,
    });

    expect(result).toMatchObject({ status: 'taken', afterStart: true, humans: 3 });
    const after = await db.execute(
      (await import('drizzle-orm'))
        .sql`select * from team_stats where season_id = ${world.seasonId} and team_id = 'team-kc'`
    );
    expect(after).toEqual(before);
  });

  it('does not count a member with no club in the humans a week waits for', async () => {
    const seats = await selectSeats(db, leagueId);
    const waiting = humansWaiting(
      seats.map((seat) => ({
        userId: seat.userId,
        teamId: seat.teamId,
        readyWeek: seat.readyWeek,
      })),
      { status: 'regular', currentWeek: 1 },
      {}
    );

    expect(waiting.seatCount).toBe(1);
  });
});
