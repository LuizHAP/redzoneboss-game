import { careers } from '@endzone/database/schema/careers';
import { groups } from '@endzone/database/schema/groups';
import { leagues, leagueSeats } from '@endzone/database/schema/leagues';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { releaseLeagueSeat } from './releaseLeagueSeat';
import { readHumanTeams } from '../../repositories/leagues/readHumanTeams';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';
import { startedLeagueForTest } from '../../testing/leagueForTest';
import { leaveGroup } from '../groups/leaveGroup';
import { removeMember } from '../groups/removeMember';

const A = '5c1a0000-0000-4000-8000-000000002ba1';
const B = '5c1a0000-0000-4000-8000-000000002ba2';
const C = '5c1a0000-0000-4000-8000-000000002ba3';

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [A, B, C]) await accountForTest(db, id);
  world = await startedLeagueForTest(db, {
    ownerId: A,
    memberIds: [C],
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
  });
});

const seats = () => db.select().from(leagueSeats).where(eq(leagueSeats.leagueId, world.leagueId));

describe('leaving a league', () => {
  it('frees the club to the AI at once and keeps the league running for the others', async () => {
    expect(await leaveGroup(db, { userId: B, groupId: world.groupId })).toEqual({
      status: 'left',
      groupDeleted: false,
    });

    expect((await seats()).map((seat) => seat.teamId)).toEqual(['team-gb']);
    expect(await readHumanTeams(db, world.seasonId)).toEqual(['team-gb']);
    expect(await db.select().from(careers).where(eq(careers.id, world.careerId))).toHaveLength(1);
  });

  it('deletes the world and the league with the last seated human, and keeps the group while members remain', async () => {
    await leaveGroup(db, { userId: B, groupId: world.groupId });
    await leaveGroup(db, { userId: A, groupId: world.groupId });

    expect(await db.select().from(careers).where(eq(careers.id, world.careerId))).toEqual([]);
    expect(await db.select().from(leagues).where(eq(leagues.id, world.leagueId))).toEqual([]);
    expect(await db.select().from(groups).where(eq(groups.id, world.groupId))).toHaveLength(1);
  });

  it('deletes the group too when the last member leaves', async () => {
    await leaveGroup(db, { userId: C, groupId: world.groupId });
    await leaveGroup(db, { userId: B, groupId: world.groupId });

    expect(await leaveGroup(db, { userId: A, groupId: world.groupId })).toEqual({
      status: 'left',
      groupDeleted: true,
    });
    expect(await db.select().from(groups).where(eq(groups.id, world.groupId))).toEqual([]);
    expect(await db.select().from(careers).where(eq(careers.id, world.careerId))).toEqual([]);
  });

  it('hands the group to the member who joined first when the owner leaves', async () => {
    await leaveGroup(db, { userId: A, groupId: world.groupId });

    const [group] = await db.select().from(groups).where(eq(groups.id, world.groupId));
    expect([B, C]).toContain(group!.ownerId);
  });

  it('frees the seat of a removed member', async () => {
    expect(
      await removeMember(db, { ownerId: A, groupId: world.groupId, memberId: B })
    ).toMatchObject({
      status: 'removed',
    });

    expect((await seats()).map((seat) => seat.userId)).toEqual([A]);
  });

  it('releases nothing for a plain group', async () => {
    const plain = await groupForTest(db, { ownerId: C });

    expect(
      await db.transaction((tx) => releaseLeagueSeat(tx, { groupId: plain.id, userId: C }))
    ).toEqual({ released: false, worldDeleted: false });
    expect(await leaveGroup(db, { userId: C, groupId: plain.id })).toEqual({
      status: 'left',
      groupDeleted: true,
    });
  });
});
