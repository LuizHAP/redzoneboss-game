import { admins } from '@endzone/database/schema/admins';
import { groupMembers } from '@endzone/database/schema/groups';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { listPlayerGroups } from './listPlayerGroups';
import { coachForTest, groupForTest } from '../../testing/groupForTest';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-10T10:00:00.000Z';
const counter = new QueryCounter();

let db: Database;

beforeEach(async () => {
  counter.reset();
  db = await createTestDatabase({ logger: counter });
});

describe('listPlayerGroups', () => {
  it('lists nothing for an account in no group', async () => {
    const ann = await coachForTest(db, 'team-gb', { points: 5, recordedAt: THIS_WEEK });
    await groupForTest(db, { ownerId: (await coachForTest(db, 'team-kc')).userId });

    expect(await listPlayerGroups(db, ann.userId, NOW)).toEqual([]);
  });

  it('gives each group its name, owner flag, member count and the viewer place on the week board', async () => {
    const ann = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
    const bob = await coachForTest(db, 'team-kc', { points: 30, recordedAt: THIS_WEEK });
    const cat = await coachForTest(db, 'team-gb');
    const own = await groupForTest(db, { ownerId: ann.userId, name: 'Liga da Firma' });
    const joined = await groupForTest(db, {
      ownerId: bob.userId,
      name: 'Os Cornetas',
      memberIds: [ann.userId, cat.userId],
    });
    await groupForTest(db, { ownerId: cat.userId, name: 'Vazio', memberIds: [ann.userId] });

    const summaries = await listPlayerGroups(db, ann.userId, NOW);

    expect(summaries).toHaveLength(3);
    expect(summaries.find((group) => group.id === own.id)).toEqual({
      id: own.id,
      name: 'Liga da Firma',
      isOwner: true,
      memberCount: 1,
      weekPosition: 1,
    });
    expect(summaries.find((group) => group.id === joined.id)).toMatchObject({
      name: 'Os Cornetas',
      isOwner: false,
      memberCount: 3,
      weekPosition: 2,
    });
    expect(summaries.find((group) => group.name === 'Vazio')).toMatchObject({ weekPosition: 1 });
  });

  it('puts a member with no points last', async () => {
    const ann = await coachForTest(db, 'team-gb');
    const bob = await coachForTest(db, 'team-kc', { points: 30, recordedAt: THIS_WEEK });
    await groupForTest(db, { ownerId: bob.userId, memberIds: [ann.userId] });

    expect(await listPlayerGroups(db, ann.userId, NOW)).toMatchObject([
      { memberCount: 2, weekPosition: 2 },
    ]);
  });

  it('gives an admin member no place but counts them', async () => {
    const ann = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
    const bob = await coachForTest(db, 'team-kc', { points: 30, recordedAt: THIS_WEEK });
    await db.insert(admins).values({ userId: ann.userId });
    await groupForTest(db, { ownerId: bob.userId, memberIds: [ann.userId] });

    expect(await listPlayerGroups(db, ann.userId, NOW)).toMatchObject([
      { memberCount: 2, weekPosition: null },
    ]);
  });

  it('does not list a group the account was removed from', async () => {
    const ann = await coachForTest(db, 'team-gb');
    const bob = await coachForTest(db, 'team-kc');
    const group = await groupForTest(db, { ownerId: bob.userId, memberIds: [ann.userId] });
    await db
      .delete(groupMembers)
      .where(and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, ann.userId)));

    expect(await listPlayerGroups(db, ann.userId, NOW)).toEqual([]);
  });

  it('runs the same statements for 3 groups as for 1', async () => {
    const ann = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
    const bob = await coachForTest(db, 'team-kc', { points: 30, recordedAt: THIS_WEEK });
    await groupForTest(db, { ownerId: ann.userId, memberIds: [bob.userId] });
    counter.reset();
    await listPlayerGroups(db, ann.userId, NOW);
    const forOne = counter.count();

    await groupForTest(db, { ownerId: bob.userId, memberIds: [ann.userId] });
    await groupForTest(db, { ownerId: ann.userId });
    counter.reset();
    await listPlayerGroups(db, ann.userId, NOW);

    expect(counter.count()).toBe(forOne);
  });
});
