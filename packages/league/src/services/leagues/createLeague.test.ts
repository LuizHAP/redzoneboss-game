import { groupMembers, groups } from '@endzone/database/schema/groups';
import { leagueSeats, leagues } from '@endzone/database/schema/leagues';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { createLeague } from './createLeague';
import type { CreateLeagueInput } from './types';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000007a1';
const OTHER = '5c1a0000-0000-4000-8000-0000000007a2';

let db: Database;

const input = (patch: Partial<CreateLeagueInput> = {}): CreateLeagueInput => ({
  userId: OWNER,
  name: 'Os Amigos',
  deadlineMinutes: 1260,
  timeZone: 'America/Sao_Paulo',
  teamId: 'team-gb',
  admin: false,
  usernameChosen: true,
  ...patch,
});

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
  await accountForTest(db, OTHER);
});

describe('createLeague', () => {
  it('stores the group, the lobby league with its time and zone, and the owner seat', async () => {
    const result = await createLeague(db, input());

    if (result.status !== 'created') throw new Error('expected a created league');
    const [group] = await db.select().from(groups);
    const [league] = await db.select().from(leagues);
    const [seat] = await db.select().from(leagueSeats);
    expect(group).toMatchObject({ id: result.group.id, ownerId: OWNER, name: 'Os Amigos' });
    expect(league).toMatchObject({
      id: result.leagueId,
      groupId: group!.id,
      status: 'lobby',
      deadlineMinutes: 1260,
      timeZone: 'America/Sao_Paulo',
    });
    expect(seat).toMatchObject({ leagueId: league!.id, userId: OWNER, teamId: 'team-gb' });
    expect((await db.select().from(groupMembers)).map((member) => member.userId)).toEqual([OWNER]);
  });

  it('refuses a second league for the account and creates nothing', async () => {
    await createLeague(db, input());

    expect(await createLeague(db, input({ name: 'Outra', teamId: 'team-kc' }))).toEqual({
      status: 'refused',
      reason: 'already_in_league',
    });
    expect(await db.select().from(leagues)).toHaveLength(1);
  });

  it("refuses an account that is in another league's group with no club", async () => {
    await leagueForTest(db, { ownerId: OTHER, memberIds: [OWNER] });

    expect(await createLeague(db, input())).toEqual({
      status: 'refused',
      reason: 'already_in_league',
    });
  });

  it('refuses an account in 3 groups and creates nothing', async () => {
    for (const name of ['Um grupo', 'Dois grupos', 'Tres grupos']) {
      await groupForTest(db, { ownerId: OTHER, name, memberIds: [OWNER] });
    }

    expect(await createLeague(db, input())).toEqual({ status: 'refused', reason: 'group_limit' });
    expect(await db.select().from(leagues)).toEqual([]);
    expect(await db.select().from(groups)).toHaveLength(3);
  });

  it('refuses an account with no chosen username and an admin', async () => {
    expect(await createLeague(db, input({ usernameChosen: false }))).toEqual({
      status: 'refused',
      reason: 'username_not_chosen',
    });
    expect(await createLeague(db, input({ admin: true }))).toEqual({
      status: 'refused',
      reason: 'admin_account',
    });
    expect(await db.select().from(groups)).toEqual([]);
  });

  it.each(['ab', 'a'.repeat(31)])('refuses the name %j', async (name) => {
    await expect(createLeague(db, input({ name }))).rejects.toMatchObject({ statusCode: 400 });
  });

  it('refuses a time zone Intl rejects and a time of day out of range', async () => {
    await expect(createLeague(db, input({ timeZone: 'Mars/Base' }))).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(createLeague(db, input({ deadlineMinutes: 1440 }))).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('refuses a club that does not exist and creates nothing', async () => {
    expect(await createLeague(db, input({ teamId: 'team-nowhere' }))).toEqual({
      status: 'refused',
      reason: 'unknown_club',
    });

    expect(await db.select().from(groups)).toEqual([]);
    expect(await db.select().from(leagues)).toEqual([]);
  });
});
