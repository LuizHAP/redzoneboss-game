import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { groupMembers, groups } from '@endzone/database/schema/groups';
import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { RANKING_BOARDS } from '@endzone/shared/types/ranking';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';
import { leaveGroup } from './leaveGroup';
import { listPlayerGroups } from './listPlayerGroups';
import { loadGroupPage } from './loadGroupPage';
import { coachForTest, groupForTest } from '../../testing/groupForTest';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-10T10:00:00.000Z';
const CODE = 'K7M4QX9P';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function arrange() {
  const owner = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
  const second = await coachForTest(db, 'team-kc', { points: 20, recordedAt: THIS_WEEK });
  const third = await coachForTest(db, 'team-sf', { points: 5, recordedAt: THIS_WEEK });
  const group = await groupForTest(db, {
    ownerId: owner.userId,
    code: CODE,
    memberIds: [second.userId, third.userId],
  });
  return { owner, second, third, group };
}

describe('leaveGroup', () => {
  it('takes a member off the three boards and out of their list at once', async () => {
    const { owner, second, group } = await arrange();

    expect(await leaveGroup(db, { userId: second.userId, groupId: group.id })).toEqual({
      status: 'left',
      groupDeleted: false,
    });

    const page = await loadGroupPage(db, { viewerId: owner.userId, groupId: group.id }, NOW);
    for (const kind of RANKING_BOARDS) expect(page!.boards[kind].rows).toHaveLength(2);
    expect(await listPlayerGroups(db, second.userId, NOW)).toEqual([]);
    expect(await loadGroupPage(db, { viewerId: second.userId, groupId: group.id }, NOW)).toBeNull();
  });

  it('hands the owner seat to the member who joined first', async () => {
    const { owner, second, third, group } = await arrange();

    await leaveGroup(db, { userId: owner.userId, groupId: group.id });

    const page = await loadGroupPage(db, { viewerId: third.userId, groupId: group.id }, NOW);
    const [stored] = await db.select().from(groups).where(eq(groups.id, group.id));
    expect(stored!.ownerId).toBe(second.userId);
    expect(page!.group.ownerUsername).toBe(
      (await db.select().from(users).where(eq(users.id, second.userId)))[0]!.username
    );
    expect(page!.group.isOwner).toBe(false);
  });

  it('deletes the group when the last member leaves, and its code stops working', async () => {
    const owner = await coachForTest(db, 'team-gb');
    const stranger = await coachForTest(db, 'team-kc');
    const group = await groupForTest(db, { ownerId: owner.userId, code: CODE });

    expect(await leaveGroup(db, { userId: owner.userId, groupId: group.id })).toEqual({
      status: 'left',
      groupDeleted: true,
    });

    expect(await db.select().from(groups).where(eq(groups.id, group.id))).toEqual([]);
    expect(await db.select().from(groupMembers).where(eq(groupMembers.groupId, group.id))).toEqual(
      []
    );
    expect(await joinGroup(db, { userId: stranger.userId, code: CODE }, NOW)).toEqual({
      status: 'refused',
      reason: 'wrong_code',
    });
  });

  it('answers not_member for a caller outside the group, an unknown id and a malformed id', async () => {
    const { group } = await arrange();
    const stranger = await coachForTest(db, 'team-dal');

    expect(await leaveGroup(db, { userId: stranger.userId, groupId: group.id })).toEqual({
      status: 'not_member',
    });
    expect(
      await leaveGroup(db, {
        userId: stranger.userId,
        groupId: '2f8c1d7e-0000-4000-8000-0000000000aa',
      })
    ).toEqual({ status: 'not_member' });
    expect(await leaveGroup(db, { userId: stranger.userId, groupId: 'nope' })).toEqual({
      status: 'not_member',
    });
  });

  it('keeps the leaver account and points, and lets them join again with the code', async () => {
    const { second, group } = await arrange();

    await leaveGroup(db, { userId: second.userId, groupId: group.id });

    expect(await db.select().from(users).where(eq(users.id, second.userId))).toHaveLength(1);
    expect(
      await db.select().from(careerGamePoints).where(eq(careerGamePoints.userId, second.userId))
    ).toHaveLength(1);
    expect(await joinGroup(db, { userId: second.userId, code: CODE }, NOW)).toMatchObject({
      status: 'joined',
    });
  });
});
