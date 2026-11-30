import { groupMembers } from '@endzone/database/schema/groups';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadGroupPage } from './loadGroupPage';
import { coachForTest, groupForTest } from '../../testing/groupForTest';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-10T10:00:00.000Z';
const UNKNOWN_ID = '6b2c0000-0000-4000-8000-0000000000ff';
const counter = new QueryCounter();

let db: Database;

beforeEach(async () => {
  counter.reset();
  db = await createTestDatabase({ logger: counter });
});

async function arrange() {
  const owner = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
  const member = await coachForTest(db, 'team-kc', { points: 20, recordedAt: THIS_WEEK });
  const outsider = await coachForTest(db, 'team-sf', { points: 5, recordedAt: THIS_WEEK });
  const group = await groupForTest(db, { ownerId: owner.userId, memberIds: [member.userId] });
  return { owner, member, outsider, group };
}

describe('loadGroupPage access', () => {
  it('answers a non-member, a removed member, an unknown id and a malformed id the same way', async () => {
    const { member, outsider, group } = await arrange();
    await db
      .delete(groupMembers)
      .where(and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, member.userId)));

    const answers = [
      await loadGroupPage(db, { viewerId: outsider.userId, groupId: group.id }, NOW),
      await loadGroupPage(db, { viewerId: member.userId, groupId: group.id }, NOW),
      await loadGroupPage(db, { viewerId: outsider.userId, groupId: UNKNOWN_ID }, NOW),
      await loadGroupPage(db, { viewerId: outsider.userId, groupId: 'not-a-uuid' }, NOW),
    ];

    expect(answers).toEqual([null, null, null, null]);
  });

  it('reads only the membership for an account that is not in the group', async () => {
    const { outsider, group } = await arrange();
    counter.reset();

    await loadGroupPage(db, { viewerId: outsider.userId, groupId: group.id }, NOW);

    expect(counter.count()).toBe(1);
    expect(counter.statements[0]).toMatch(/"group_members"/);
    expect(counter.count(/"users"|career_game_points|"groups"/)).toBe(0);
  });
});
