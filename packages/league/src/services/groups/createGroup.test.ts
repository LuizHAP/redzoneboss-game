import { groupMembers, groups } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { isGroupCode } from '@endzone/shared/utils/groupCode';
import { beforeEach, describe, expect, it } from 'vitest';

import { createGroup } from './createGroup';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';

let db: Database;
let accounts = 0;

beforeEach(async () => {
  db = await createTestDatabase();
});

const account = () => {
  accounts += 1;
  return accountForTest(db, `6b2c0000-0000-4000-8000-${String(accounts).padStart(12, '0')}`);
};

const storedGroups = () => db.select().from(groups);

describe('createGroup', () => {
  it('stores the group with its owner as the only member, a trimmed name and a valid code', async () => {
    const ownerId = await account();

    const result = await createGroup(db, { userId: ownerId, name: '  Os Cornetas  ' });

    expect(result.status).toBe('created');
    if (result.status !== 'created') return;
    expect(result.group.name).toBe('Os Cornetas');
    expect(isGroupCode(result.group.code)).toBe(true);
    expect(result.groupsOfAccount).toBe(1);
    const [row] = await storedGroups();
    expect(row).toMatchObject({ id: result.group.id, name: 'Os Cornetas', ownerId });
    expect(await db.select().from(groupMembers)).toMatchObject([
      { groupId: result.group.id, userId: ownerId },
    ]);
  });

  it.each(['abc', 'a'.repeat(30)])('accepts a name of %s characters', async (name) => {
    const result = await createGroup(db, { userId: await account(), name });
    expect(result.status).toBe('created');
    expect(await storedGroups()).toHaveLength(1);
  });

  it.each(['ab', 'a'.repeat(31), '   ', ' ab '])(
    'refuses the name "%s" and writes nothing',
    async (name) => {
      await expect(createGroup(db, { userId: await account(), name })).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(await storedGroups()).toEqual([]);
      expect(await db.select().from(groupMembers)).toEqual([]);
    }
  );

  it('refuses the 4th group of an account in 3, owned and joined mixed, and creates nothing', async () => {
    const ownerId = await account();
    const other = await account();
    await groupForTest(db, { ownerId });
    await groupForTest(db, { ownerId });
    await groupForTest(db, { ownerId: other, memberIds: [ownerId] });

    expect(await createGroup(db, { userId: ownerId, name: 'Quarto' })).toEqual({
      status: 'refused',
      reason: 'group_limit',
    });
    expect(await storedGroups()).toHaveLength(3);
  });

  it('makes one group out of two creations at once for an account with 2 groups', async () => {
    const ownerId = await account();
    await groupForTest(db, { ownerId });
    await groupForTest(db, { ownerId });

    const results = await Promise.all([
      createGroup(db, { userId: ownerId, name: 'Primeiro' }),
      createGroup(db, { userId: ownerId, name: 'Segundo' }),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual(['created', 'refused']);
    expect(await storedGroups()).toHaveLength(3);
  });

  it('draws another code when the first one is taken', async () => {
    const ownerId = await account();
    const taken = await groupForTest(db, { ownerId: await account() });
    const codes = [taken.code, 'K7M4QX9P'];

    const result = await createGroup(
      db,
      { userId: ownerId, name: 'Os Cornetas' },
      { newCode: () => codes.shift()! }
    );

    expect(result).toMatchObject({ status: 'created', group: { code: 'K7M4QX9P' } });
  });

  it('gives up after 5 codes that are all taken', async () => {
    const taken = await groupForTest(db, { ownerId: await account() });

    await expect(
      createGroup(
        db,
        { userId: await account(), name: 'Os Cornetas' },
        { newCode: () => taken.code }
      )
    ).rejects.toThrow();
    expect(await storedGroups()).toHaveLength(1);
  });
});
