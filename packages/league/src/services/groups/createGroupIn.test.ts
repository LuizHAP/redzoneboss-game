import { groupMembers, groups } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { createGroupIn } from './createGroupIn';
import { accountForTest } from '../../testing/accountForTest';

const OWNER = '6b2c0000-0000-4000-8000-0000000000e1';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
});

describe('createGroupIn', () => {
  it('makes the group inside the caller transaction and rolls back with it', async () => {
    await expect(
      db.transaction(async (tx) => {
        const result = await createGroupIn(tx, { userId: OWNER, name: 'Os Amigos' });
        expect(result.status).toBe('created');
        throw new Error('the caller fails after the group');
      })
    ).rejects.toThrow('the caller fails');

    expect(await db.select().from(groups)).toEqual([]);
    expect(await db.select().from(groupMembers)).toEqual([]);
  });

  it('keeps the group when the caller commits', async () => {
    await db.transaction((tx) => createGroupIn(tx, { userId: OWNER, name: 'Os Amigos' }));

    expect(await db.select().from(groups)).toHaveLength(1);
  });
});
