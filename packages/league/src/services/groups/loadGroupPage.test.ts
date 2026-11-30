import { admins } from '@endzone/database/schema/admins';
import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { RANKING_BOARDS } from '@endzone/shared/types/ranking';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadGroupPage } from './loadGroupPage';
import { accountForTest } from '../../testing/accountForTest';
import { coachForTest, groupForTest, pointsForTest } from '../../testing/groupForTest';
import { loadRankingBoards } from '../ranking/loadRankingBoards';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-10T10:00:00.000Z';
const BEFORE_MONDAY = '2026-11-08T23:59:59.000Z';

let db: Database;
let accounts = 0;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function named(userId: string, username: string) {
  await db.update(users).set({ username }).where(eq(users.id, userId));
  return userId;
}

async function bareAccount(username: string) {
  accounts += 1;
  const id = `6b2c0000-0000-4000-8000-${String(accounts).padStart(12, '0')}`;
  return named(await accountForTest(db, id), username);
}

async function coach(username: string, teamId: string, points?: number, recordedAt = THIS_WEEK) {
  const made = await coachForTest(
    db,
    teamId,
    points === undefined ? undefined : { points, recordedAt }
  );
  await named(made.userId, username);
  return made;
}

const usernames = (
  page: Awaited<ReturnType<typeof loadGroupPage>>,
  board: 'week' | 'season' | 'career'
) => page!.boards[board].rows.map((row) => row.username);

describe('loadGroupPage', () => {
  it('gives every member the same rows in the same order, each with their own row marked', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const bob = await coach('bob_punt', 'team-kc', 35);
    const cat = await coach('cat_sack', 'team-gb', 10);
    const group = await groupForTest(db, {
      ownerId: ann.userId,
      memberIds: [bob.userId, cat.userId],
    });

    const asAnn = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);
    const asBob = await loadGroupPage(db, { viewerId: bob.userId, groupId: group.id }, NOW);

    for (const board of RANKING_BOARDS) {
      expect(usernames(asAnn, board)).toEqual(['bob_punt', 'ann_blitz', 'cat_sack']);
      expect(usernames(asBob, board)).toEqual(usernames(asAnn, board));
      expect(
        asAnn!.boards[board].rows.filter((row) => row.isMe).map((row) => row.username)
      ).toEqual(['ann_blitz']);
      expect(
        asBob!.boards[board].rows.filter((row) => row.isMe).map((row) => row.username)
      ).toEqual(['bob_punt']);
    }
    expect(asAnn!.boards.week.rows.map((row) => row.points)).toEqual([35, 20, 10]);
  });

  it('keeps a game from before this Monday on season and career and off the week', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20, BEFORE_MONDAY);
    const bob = await coach('bob_punt', 'team-kc', 5);
    await pointsForTest(db, ann, { points: 7, recordedAt: THIS_WEEK });
    const group = await groupForTest(db, { ownerId: ann.userId, memberIds: [bob.userId] });

    const page = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);

    expect(page!.boards.week.rows.map((row) => [row.username, row.points])).toEqual([
      ['ann_blitz', 7],
      ['bob_punt', 5],
    ]);
    for (const board of ['season', 'career'] as const) {
      expect(page!.boards[board].rows.map((row) => [row.username, row.points])).toEqual([
        ['ann_blitz', 27],
        ['bob_punt', 5],
      ]);
    }
  });

  it('lists a member with no career and one who never played last, with 0 points', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const idle = await coach('zed_idle', 'team-kc');
    const none = await bareAccount('dan_nocareer');
    const group = await groupForTest(db, { ownerId: ann.userId, memberIds: [idle.userId, none] });

    const page = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);

    expect(
      page!.boards.career.rows.map((row) => [row.username, row.points, row.team === null])
    ).toEqual([
      ['ann_blitz', 20, false],
      ['dan_nocareer', 0, true],
      ['zed_idle', 0, false],
    ]);
  });

  it('keeps the public tie-break for equal points', async () => {
    const later = await coach('zed_late', 'team-gb', 10, '2026-11-10T11:00:00.000Z');
    const first = await coach('amy_first', 'team-kc', 10, '2026-11-10T09:00:00.000Z');
    const group = await groupForTest(db, { ownerId: later.userId, memberIds: [first.userId] });

    const page = await loadGroupPage(db, { viewerId: later.userId, groupId: group.id }, NOW);

    expect(usernames(page, 'week')).toEqual(['amy_first', 'zed_late']);
  });

  it('lists a member who left the public ranking', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const bob = await coach('bob_punt', 'team-kc', 35);
    await db.update(users).set({ showInRanking: false }).where(eq(users.id, bob.userId));
    const group = await groupForTest(db, { ownerId: ann.userId, memberIds: [bob.userId] });

    const page = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);

    expect(usernames(page, 'week')).toEqual(['bob_punt', 'ann_blitz']);
  });

  it('does not list an admin member but counts them', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const boss = await coach('boss_admin', 'team-kc', 99);
    await db.insert(admins).values({ userId: boss.userId });
    const group = await groupForTest(db, { ownerId: ann.userId, memberIds: [boss.userId] });

    const page = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);

    expect(usernames(page, 'week')).toEqual(['ann_blitz']);
    expect(page!.group.memberCount).toBe(2);
  });

  it('orders visible members as the public ranking does for the same points', async () => {
    const members = [
      await coach('ann_blitz', 'team-gb', 20),
      await coach('bob_punt', 'team-kc', 35),
      await coach('cat_sack', 'team-gb', 20, '2026-11-09T05:00:00.000Z'),
    ];
    const group = await groupForTest(db, {
      ownerId: members[0]!.userId,
      memberIds: members.slice(1).map((member) => member.userId),
    });

    const page = await loadGroupPage(db, { viewerId: members[0]!.userId, groupId: group.id }, NOW);
    const publicPage = await loadRankingBoards(db, null, NOW);

    for (const board of RANKING_BOARDS) {
      expect(usernames(page, board)).toEqual(
        publicPage.boards[board].rows.map((row) => row.username)
      );
    }
  });

  it("gives the group's owner, member count and code", async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const bob = await coach('bob_punt', 'team-kc');
    const group = await groupForTest(db, {
      ownerId: ann.userId,
      name: 'Os Cornetas',
      code: 'K7M4QX9P',
      memberIds: [bob.userId],
    });

    const asBob = await loadGroupPage(db, { viewerId: bob.userId, groupId: group.id }, NOW);
    const asAnn = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);

    expect(asBob!.group).toEqual({
      id: group.id,
      name: 'Os Cornetas',
      code: 'K7M4QX9P',
      ownerUsername: 'ann_blitz',
      isOwner: false,
      memberCount: 2,
    });
    expect(asAnn!.group.isOwner).toBe(true);
  });

  it("leaves the public ranking's answer as it was", async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const bob = await coach('bob_punt', 'team-kc', 35);
    const group = await groupForTest(db, { ownerId: ann.userId, memberIds: [bob.userId] });
    const before = await loadRankingBoards(db, ann.userId, NOW);

    await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);

    expect(await loadRankingBoards(db, ann.userId, NOW)).toEqual(before);
  });

  it('gives only the owner the member ids', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const bob = await coach('bob_punt', 'team-kc', 35);
    const group = await groupForTest(db, { ownerId: ann.userId, memberIds: [bob.userId] });

    const asAnn = await loadGroupPage(db, { viewerId: ann.userId, groupId: group.id }, NOW);
    const asBob = await loadGroupPage(db, { viewerId: bob.userId, groupId: group.id }, NOW);

    expect(asAnn!.boards.week.rows.find((row) => row.username === 'bob_punt')!.memberId).toBe(
      bob.userId
    );
    expect(asBob!.boards.week.rows.every((row) => row.memberId === null)).toBe(true);
  });

  it('answers null for a group that does not exist', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);

    expect(
      await loadGroupPage(
        db,
        { viewerId: ann.userId, groupId: '6b2c0000-0000-4000-8000-00000000ffff' },
        NOW
      )
    ).toBeNull();
  });

  it('answers null for an account that is not in the group', async () => {
    const ann = await coach('ann_blitz', 'team-gb', 20);
    const outsider = await coach('out_sider', 'team-kc', 5);
    const group = await groupForTest(db, { ownerId: ann.userId });

    expect(
      await loadGroupPage(db, { viewerId: outsider.userId, groupId: group.id }, NOW)
    ).toBeNull();
  });
});
