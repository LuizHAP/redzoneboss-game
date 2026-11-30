import { groupJoinAttempts, groupMembers } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';

const CODE = 'K7M4QX9P';

let db: Database;
let accounts = 0;

beforeEach(async () => {
  db = await createTestDatabase();
});

const account = () => {
  accounts += 1;
  return accountForTest(db, `6b2c0000-0000-4000-8000-${String(accounts).padStart(12, '0')}`);
};
const membersOf = async (groupId: string) =>
  (await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId))).length;
const attempts = () => db.select().from(groupJoinAttempts);

describe('joinGroup', () => {
  it('joins with the code in lower or upper case and answers the member count', async () => {
    const group = await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();
    const bob = await account();

    expect(await joinGroup(db, { userId: ann, code: 'k7m4qx9p' })).toEqual({
      status: 'joined',
      groupId: group.id,
      memberCount: 2,
    });
    expect(await joinGroup(db, { userId: bob, code: CODE })).toEqual({
      status: 'joined',
      groupId: group.id,
      memberCount: 3,
    });
    expect(await membersOf(group.id)).toBe(3);
  });

  it('answers already_member for the same account again and changes nothing', async () => {
    const group = await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();
    await joinGroup(db, { userId: ann, code: CODE });

    expect(await joinGroup(db, { userId: ann, code: CODE })).toEqual({
      status: 'already_member',
      groupId: group.id,
      memberCount: 2,
    });
    expect(await membersOf(group.id)).toBe(2);
    expect(await attempts()).toEqual([]);
  });

  it('refuses a wrong code and keeps the attempt after the transaction', async () => {
    await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();

    expect(await joinGroup(db, { userId: ann, code: 'H3TWR8NB' })).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await attempts()).toMatchObject([{ userId: ann }]);
  });

  it('refuses a malformed code as a wrong one and counts it', async () => {
    const ann = await account();

    expect(await joinGroup(db, { userId: ann, code: 'abc' })).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await attempts()).toHaveLength(1);
  });

  it('refuses the code a group was rotated away from', async () => {
    const group = await groupForTest(db, { ownerId: await account(), code: 'R5NXC2HK' });
    const ann = await account();

    expect(await joinGroup(db, { userId: ann, code: CODE })).toMatchObject({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await membersOf(group.id)).toBe(1);
  });

  it('refuses a group of 20 and does not add the account', async () => {
    const memberIds = await Promise.all(Array.from({ length: 19 }, account));
    const group = await groupForTest(db, { ownerId: await account(), code: CODE, memberIds });
    const ann = await account();

    expect(await joinGroup(db, { userId: ann, code: CODE })).toEqual({
      status: 'refused',
      reason: 'group_full',
    });
    expect(await membersOf(group.id)).toBe(20);
    expect(await attempts()).toEqual([]);
  });

  it('refuses an account already in 3 groups, but answers already_member for one it is in', async () => {
    const ann = await account();
    const owner = await account();
    const inside = await groupForTest(db, { ownerId: owner, code: CODE, memberIds: [ann] });
    await groupForTest(db, { ownerId: ann });
    await groupForTest(db, { ownerId: owner, memberIds: [ann] });
    const target = await groupForTest(db, { ownerId: owner, code: 'H3TWR8NB' });

    expect(await joinGroup(db, { userId: ann, code: 'H3TWR8NB' })).toEqual({
      status: 'refused',
      reason: 'group_limit',
    });
    expect(await membersOf(target.id)).toBe(1);
    expect(await joinGroup(db, { userId: ann, code: CODE })).toMatchObject({
      status: 'already_member',
      groupId: inside.id,
    });
  });

  it('stores the account and the time of an attempt and no column that could hold the code', async () => {
    await joinGroup(db, { userId: await account(), code: 'H3TWR8NB' });

    const [row] = await attempts();
    expect(Object.keys(row!).sort()).toEqual(['attemptedAt', 'id', 'userId']);
    expect(JSON.stringify(row)).not.toContain('H3TWR8NB');
  });
});
