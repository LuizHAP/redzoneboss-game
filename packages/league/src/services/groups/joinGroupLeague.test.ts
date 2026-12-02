import { groupMembers } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER_A = '6b2c0000-0000-4000-8000-0000000000f1';
const OWNER_B = '6b2c0000-0000-4000-8000-0000000000f2';
const FRIEND = '6b2c0000-0000-4000-8000-0000000000f3';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [OWNER_A, OWNER_B, FRIEND]) await accountForTest(db, id);
});

describe('joinGroup with leagues', () => {
  it('flags the join of a league group', async () => {
    const league = await leagueForTest(db, { ownerId: OWNER_A });

    expect(await joinGroup(db, { userId: FRIEND, code: league.code })).toEqual({
      status: 'joined',
      groupId: league.groupId,
      memberCount: 2,
      league: true,
    });
  });

  it("refuses a league's group to an account already in another league's group, inserting nothing", async () => {
    await leagueForTest(db, { ownerId: OWNER_A, memberIds: [FRIEND] });
    const other = await leagueForTest(db, { ownerId: OWNER_B });

    expect(await joinGroup(db, { userId: FRIEND, code: other.code })).toEqual({
      status: 'refused',
      reason: 'already_in_league',
    });
    const members = await db.select().from(groupMembers);
    expect(members.filter((member) => member.groupId === other.groupId)).toHaveLength(1);
  });

  it('lets an account in a league join a plain group', async () => {
    await leagueForTest(db, { ownerId: OWNER_A, memberIds: [FRIEND] });
    const plain = await groupForTest(db, { ownerId: OWNER_B });

    expect(await joinGroup(db, { userId: FRIEND, code: plain.code })).toMatchObject({
      status: 'joined',
      groupId: plain.id,
    });
  });

  it('keeps the member limit for a league group', async () => {
    const members = Array.from(
      { length: 19 },
      (_, index) => `6b2c0000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`
    );
    for (const id of members) await accountForTest(db, id);
    const league = await leagueForTest(db, { ownerId: OWNER_A, memberIds: members });

    expect(await joinGroup(db, { userId: FRIEND, code: league.code })).toEqual({
      status: 'refused',
      reason: 'group_full',
    });
  });
});
