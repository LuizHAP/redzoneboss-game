import { groupJoinAttempts, groupMembers } from '@endzone/database/schema/groups';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { count, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { previewInvite } from './previewInvite';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';

const CODE = 'K7M4QX9P';
const WRONG = 'H3TWR8NB';
const START = new Date('2026-11-11T12:00:00Z');
const counter = new QueryCounter();

let db: Database;
let accounts = 0;

beforeEach(async () => {
  counter.reset();
  db = await createTestDatabase({ logger: counter });
});

const account = () => {
  accounts += 1;
  return accountForTest(db, `6b2c0000-0000-4000-8000-${String(accounts).padStart(12, '0')}`);
};
const attempts = async () =>
  (await db.select({ total: count() }).from(groupJoinAttempts))[0]!.total;
const members = async (groupId: string) =>
  (await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId))).length;

describe('previewInvite', () => {
  it('shows the name and member count for a right code and writes nothing', async () => {
    const group = await groupForTest(db, {
      ownerId: await account(),
      code: CODE,
      name: 'Os Cornetas',
      memberIds: [await account()],
    });
    const ann = await account();

    const result = await previewInvite(db, { userId: ann, code: 'k7m4-qx9p' }, START);

    expect(result).toEqual({ status: 'ready', preview: { name: 'Os Cornetas', memberCount: 2 } });
    expect(await attempts()).toBe(0);
    expect(await members(group.id)).toBe(2);
  });

  it('answers wrong_code for a wrong and a malformed code, and counts each', async () => {
    await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();

    expect(await previewInvite(db, { userId: ann, code: WRONG }, START)).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await previewInvite(db, { userId: ann, code: 'abc' }, START)).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await attempts()).toBe(2);
  });

  it('locks the account after 5 wrong previews and answers locked without reading the group', async () => {
    await groupForTest(db, { ownerId: await account(), code: CODE });
    const ann = await account();
    for (let index = 0; index < 5; index += 1) {
      await previewInvite(
        db,
        { userId: ann, code: WRONG },
        new Date(START.getTime() + index * 60_000)
      );
    }
    counter.reset();

    const result = await previewInvite(
      db,
      { userId: ann, code: CODE },
      new Date(START.getTime() + 5 * 60_000)
    );

    expect(result).toEqual({ status: 'locked', minutes: 10 });
    expect(counter.count(/from "groups"/)).toBe(0);
    expect(await attempts()).toBe(5);
  });

  it('answers already_member with the group id', async () => {
    const owner = await account();
    const group = await groupForTest(db, { ownerId: owner, code: CODE });

    expect(await previewInvite(db, { userId: owner, code: CODE }, START)).toEqual({
      status: 'already_member',
      groupId: group.id,
    });
  });

  it('answers wrong_code for a code that was rotated out', async () => {
    await groupForTest(db, { ownerId: await account(), code: 'M2N3P4Q5' });

    expect(await previewInvite(db, { userId: await account(), code: CODE }, START)).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
  });
});
