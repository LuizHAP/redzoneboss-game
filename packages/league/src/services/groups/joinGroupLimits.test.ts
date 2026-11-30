import { groupJoinAttempts, groupMembers } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';
import { readJoinLock } from './readJoinLock';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';

const CODE = 'K7M4QX9P';
const WRONG = 'H3TWR8NB';
const START = new Date('2026-11-11T12:00:00Z');
const minutesAfter = (minutes: number) => new Date(START.getTime() + minutes * 60_000);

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

async function wrongCodes(userId: string, count: number) {
  for (let index = 0; index < count; index += 1) {
    await joinGroup(db, { userId, code: WRONG }, minutesAfter(index));
  }
}

describe('the join attempt limit', () => {
  it('lets a right code join after 4 wrong ones without clearing the count, then locks at the 5th', async () => {
    const group = await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();
    await wrongCodes(ann, 4);

    expect(await joinGroup(db, { userId: ann, code: CODE }, minutesAfter(4))).toMatchObject({
      status: 'joined',
    });
    expect(await attempts()).toHaveLength(4);
    expect(await joinGroup(db, { userId: ann, code: WRONG }, minutesAfter(5))).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await joinGroup(db, { userId: ann, code: CODE }, minutesAfter(6))).toEqual({
      status: 'locked',
      minutes: 9,
    });
    expect(await membersOf(group.id)).toBe(2);
  });

  it('answers locked with the minutes for a right code after 5 wrong ones, adding no member and no attempt', async () => {
    const group = await groupForTest(db, { ownerId: await account(), code: CODE });
    const other = await account();
    const ann = await account();
    await wrongCodes(ann, 5);

    expect(await joinGroup(db, { userId: ann, code: CODE }, minutesAfter(4))).toEqual({
      status: 'locked',
      minutes: 11,
    });
    expect(await membersOf(group.id)).toBe(1);
    expect(await attempts()).toHaveLength(5);
    expect(await joinGroup(db, { userId: other, code: CODE }, minutesAfter(4))).toMatchObject({
      status: 'joined',
    });
  });

  it('lets the right code join once the oldest of the 5 attempts is 15 minutes old', async () => {
    await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();
    await wrongCodes(ann, 5);

    expect(await joinGroup(db, { userId: ann, code: CODE }, minutesAfter(15))).toMatchObject({
      status: 'joined',
    });
  });

  it('keeps attempts older than 15 minutes in the table but stops counting them', async () => {
    await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();
    await wrongCodes(ann, 5);

    await joinGroup(db, { userId: ann, code: CODE }, minutesAfter(60));

    expect(await attempts()).toHaveLength(5);
  });

  it('deletes attempts older than 7 days, of any account, on the next join', async () => {
    const ann = await account();
    const bob = await account();
    await db.execute(
      sql`insert into group_join_attempts (user_id, attempted_at) values
        (${bob}, ${new Date(START.getTime() - 8 * 24 * 3_600_000).toISOString()}),
        (${ann}, ${new Date(START.getTime() - 8 * 24 * 3_600_000).toISOString()}),
        (${bob}, ${new Date(START.getTime() - 2 * 24 * 3_600_000).toISOString()})`
    );

    await joinGroup(db, { userId: ann, code: WRONG }, START);

    const left = await attempts();
    expect(left).toHaveLength(2);
    expect(left.map((row) => row.userId).sort()).toEqual([ann, bob].sort());
  });

  it('reads the lock without writing anything', async () => {
    const ann = await account();
    expect(await readJoinLock(db, ann, minutesAfter(0))).toBeNull();
    await wrongCodes(ann, 5);
    const before = await attempts();

    expect(await readJoinLock(db, ann, minutesAfter(4))).toBe(11);
    expect(await readJoinLock(db, ann, minutesAfter(15))).toBeNull();
    expect(await attempts()).toEqual(before);
  });
});

describe('joining at the same time', () => {
  it('ends with exactly 20 members when 21 accounts join a group of 1', async () => {
    const group = await groupForTest(db, { ownerId: await account(), code: CODE });
    const joiners = await Promise.all(Array.from({ length: 21 }, account));

    const results = await Promise.all(
      joiners.map((userId) => joinGroup(db, { userId, code: CODE }))
    );

    expect(await membersOf(group.id)).toBe(20);
    expect(results.filter((result) => result.status === 'joined')).toHaveLength(19);
    expect(results.filter((result) => result.status === 'refused')).toEqual([
      { status: 'refused', reason: 'group_full' },
      { status: 'refused', reason: 'group_full' },
    ]);
  });

  it('ends in 3 groups, with one join refused, when an account in 2 joins 2 at once', async () => {
    const ann = await account();
    const owner = await account();
    await groupForTest(db, { ownerId: ann });
    await groupForTest(db, { ownerId: ann });
    await groupForTest(db, { ownerId: owner, code: CODE });
    await groupForTest(db, { ownerId: owner, code: WRONG });

    const results = await Promise.all([
      joinGroup(db, { userId: ann, code: CODE }),
      joinGroup(db, { userId: ann, code: WRONG }),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual(['joined', 'refused']);
    expect((await db.select().from(groupMembers).where(eq(groupMembers.userId, ann))).length).toBe(
      3
    );
  });
});
