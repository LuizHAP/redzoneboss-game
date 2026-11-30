import { groupMembers } from '@endzone/database/schema/groups';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { isGroupCode } from '@endzone/shared/utils/groupCode';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';
import { previewInvite } from './previewInvite';
import { rotateGroupCode } from './rotateGroupCode';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';

const OLD = 'K7M4QX9P';
const TAKEN = 'H3TWR8NB';
const NOW = new Date('2026-11-11T12:00:00Z');

let db: Database;
let accounts = 0;

beforeEach(async () => {
  db = await createTestDatabase();
});

const account = () => {
  accounts += 1;
  return accountForTest(db, `6b2c0000-0000-4000-8000-${String(accounts).padStart(12, '0')}`);
};

async function arrange() {
  const owner = await account();
  const member = await account();
  const group = await groupForTest(db, { ownerId: owner, code: OLD, memberIds: [member] });
  return { owner, member, group };
}

describe('rotateGroupCode', () => {
  it('gives the owner a new valid code, keeps the members and stops the old code', async () => {
    const { owner, group } = await arrange();
    const friend = await account();

    const result = await rotateGroupCode(db, { userId: owner, groupId: group.id });

    expect(result.status).toBe('rotated');
    const code = result.status === 'rotated' ? result.code : '';
    expect(isGroupCode(code)).toBe(true);
    expect(code).not.toBe(OLD);
    expect(
      await db.select().from(groupMembers).where(eq(groupMembers.groupId, group.id))
    ).toHaveLength(2);
    expect(await joinGroup(db, { userId: friend, code: OLD }, NOW)).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await previewInvite(db, { userId: friend, code: OLD }, NOW)).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
    expect(await joinGroup(db, { userId: friend, code }, NOW)).toMatchObject({ status: 'joined' });
  });

  it('refuses a member who is not the owner and keeps the code', async () => {
    const { member, group } = await arrange();

    expect(await rotateGroupCode(db, { userId: member, groupId: group.id })).toEqual({
      status: 'not_owner',
    });
    expect(await joinGroup(db, { userId: await account(), code: OLD }, NOW)).toMatchObject({
      status: 'joined',
    });
  });

  it('answers not_found for a caller outside the group and for a malformed id', async () => {
    const { group } = await arrange();
    const stranger = await account();

    expect(await rotateGroupCode(db, { userId: stranger, groupId: group.id })).toEqual({
      status: 'not_found',
    });
    expect(await rotateGroupCode(db, { userId: stranger, groupId: 'nope' })).toEqual({
      status: 'not_found',
    });
  });

  it('stores the fresh code when the generator first returns a taken one', async () => {
    const { owner, group } = await arrange();
    await groupForTest(db, { ownerId: await account(), code: TAKEN });
    const codes = [TAKEN, 'M2N3P4Q5'];

    const result = await rotateGroupCode(
      db,
      { userId: owner, groupId: group.id },
      { newCode: () => codes.shift()! }
    );

    expect(result).toEqual({ status: 'rotated', code: 'M2N3P4Q5' });
  });
});
