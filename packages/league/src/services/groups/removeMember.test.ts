import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { RANKING_BOARDS } from '@endzone/shared/types/ranking';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';
import { loadGroupPage } from './loadGroupPage';
import { removeMember } from './removeMember';
import { coachForTest, groupForTest } from '../../testing/groupForTest';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-10T10:00:00.000Z';
const OUTSIDE_GROUP = '2f8c1d7e-0000-4000-8000-0000000000aa';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function arrange() {
  const owner = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
  const tiago = await coachForTest(db, 'team-kc', { points: 20, recordedAt: THIS_WEEK });
  const bia = await coachForTest(db, 'team-sf', { points: 5, recordedAt: THIS_WEEK });
  const group = await groupForTest(db, {
    ownerId: owner.userId,
    code: 'K7M4QX9P',
    memberIds: [tiago.userId, bia.userId],
  });
  return { owner, tiago, bia, group };
}

describe('removeMember', () => {
  it('takes the member off the three boards and the count at once', async () => {
    const { owner, tiago, group } = await arrange();

    const result = await removeMember(db, {
      ownerId: owner.userId,
      groupId: group.id,
      memberId: tiago.userId,
    });
    const page = await loadGroupPage(db, { viewerId: owner.userId, groupId: group.id }, NOW);

    expect(result).toEqual({ status: 'removed', memberCount: 2 });
    expect(page!.group.memberCount).toBe(2);
    for (const kind of RANKING_BOARDS) {
      expect(page!.boards[kind].rows).toHaveLength(2);
      expect(page!.boards[kind].rows.map((row) => row.memberId)).not.toContain(tiago.userId);
    }
  });

  it('refuses a member who is not the owner and changes nothing', async () => {
    const { tiago, bia, group } = await arrange();

    expect(
      await removeMember(db, { ownerId: tiago.userId, groupId: group.id, memberId: bia.userId })
    ).toEqual({ status: 'not_owner' });
    const page = await loadGroupPage(db, { viewerId: tiago.userId, groupId: group.id }, NOW);
    expect(page!.group.memberCount).toBe(3);
  });

  it("refuses to remove the owner's own id", async () => {
    const { owner, group } = await arrange();

    expect(
      await removeMember(db, { ownerId: owner.userId, groupId: group.id, memberId: owner.userId })
    ).toEqual({ status: 'is_owner' });
  });

  it('answers not_found for a target outside the group, a caller outside it and a malformed id', async () => {
    const { owner, group } = await arrange();
    const stranger = await coachForTest(db, 'team-dal');

    expect(
      await removeMember(db, {
        ownerId: owner.userId,
        groupId: group.id,
        memberId: stranger.userId,
      })
    ).toEqual({ status: 'not_found' });
    expect(
      await removeMember(db, {
        ownerId: stranger.userId,
        groupId: group.id,
        memberId: owner.userId,
      })
    ).toEqual({ status: 'not_found' });
    expect(
      await removeMember(db, {
        ownerId: owner.userId,
        groupId: OUTSIDE_GROUP,
        memberId: owner.userId,
      })
    ).toEqual({ status: 'not_found' });
    expect(
      await removeMember(db, { ownerId: owner.userId, groupId: 'nope', memberId: owner.userId })
    ).toEqual({ status: 'not_found' });
  });

  it('lets the removed account join again with the code while there is room', async () => {
    const { owner, tiago, group } = await arrange();
    await removeMember(db, { ownerId: owner.userId, groupId: group.id, memberId: tiago.userId });

    expect(await joinGroup(db, { userId: tiago.userId, code: group.code }, NOW)).toMatchObject({
      status: 'joined',
    });
  });
});
