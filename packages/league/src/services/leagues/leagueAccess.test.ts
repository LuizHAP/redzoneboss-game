import { groupMembers } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadLeaguePage } from './loadLeaguePage';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-000000000ab1';
const MEMBER = '5c1a0000-0000-4000-8000-000000000ab2';
const STRANGER = '5c1a0000-0000-4000-8000-000000000ab3';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [OWNER, MEMBER, STRANGER]) await accountForTest(db, id);
});

describe('league access', () => {
  it('answers the same null for an unknown id, a malformed id, a non-member and a plain group', async () => {
    const { groupId } = await leagueForTest(db, { ownerId: OWNER, memberIds: [MEMBER] });
    const plain = await groupForTest(db, { ownerId: MEMBER });

    const answers = await Promise.all([
      loadLeaguePage(db, { userId: STRANGER, groupId }),
      loadLeaguePage(db, { userId: STRANGER, groupId: '5c1a0000-0000-4000-8000-00000000ffff' }),
      loadLeaguePage(db, { userId: STRANGER, groupId: 'not-a-uuid' }),
      loadLeaguePage(db, { userId: MEMBER, groupId: plain.id }),
    ]);

    expect(answers).toEqual([null, null, null, null]);
  });

  it('answers null at once for a removed member', async () => {
    const { groupId } = await leagueForTest(db, { ownerId: OWNER, memberIds: [MEMBER] });
    expect(await loadLeaguePage(db, { userId: MEMBER, groupId })).not.toBeNull();

    await db
      .delete(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, MEMBER)));

    expect(await loadLeaguePage(db, { userId: MEMBER, groupId })).toBeNull();
  });
});
