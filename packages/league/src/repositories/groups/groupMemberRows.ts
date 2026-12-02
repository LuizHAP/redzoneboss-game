import { admins } from '@endzone/database/schema/admins';
import { groupMembers, groups, type Group } from '@endzone/database/schema/groups';
import { leagues } from '@endzone/database/schema/leagues';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { and, count, eq, inArray, sql } from 'drizzle-orm';

export interface MemberRow {
  userId: string;
  username: string;
  isAdmin: boolean;
  joinedAt: string;
}

const memberColumns = {
  userId: groupMembers.userId,
  username: users.username,
  isAdmin: sql<boolean>`exists (select 1 from ${admins} where ${admins.userId} = ${users.id})`,
  joinedAt: groupMembers.joinedAt,
};

export async function insertMember(tx: Database, groupId: string, userId: string): Promise<void> {
  await tx.insert(groupMembers).values({ groupId, userId });
}

export async function deleteMember(tx: Database, groupId: string, userId: string): Promise<void> {
  await tx
    .delete(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
}

export async function selectMembers(db: Database, groupId: string): Promise<MemberRow[]> {
  return db
    .select(memberColumns)
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(eq(groupMembers.groupId, groupId));
}

export async function countMembers(db: Database, groupId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(groupMembers)
    .where(eq(groupMembers.groupId, groupId));
  return row?.total ?? 0;
}

export async function countGroupsOf(db: Database, userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(groupMembers)
    .where(eq(groupMembers.userId, userId));
  return row?.total ?? 0;
}

export async function selectMembershipsOf(
  db: Database,
  userId: string
): Promise<{ group: Group; joinedAt: string }[]> {
  return db
    .select({ group: groups, joinedAt: groupMembers.joinedAt })
    .from(groupMembers)
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(eq(groupMembers.userId, userId))
    .orderBy(groupMembers.joinedAt);
}

export async function selectMembersOfGroups(
  db: Database,
  groupIds: string[]
): Promise<(MemberRow & { groupId: string })[]> {
  if (groupIds.length === 0) return [];

  return db
    .select({ groupId: groupMembers.groupId, ...memberColumns })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(inArray(groupMembers.groupId, groupIds));
}

export async function isGroupMember(
  db: Database,
  groupId: string,
  userId: string
): Promise<boolean> {
  const [row] = await db
    .select({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
  return row !== undefined;
}

export async function selectLeagueGroupIdOf(db: Database, userId: string): Promise<string | null> {
  const [row] = await db
    .select({ groupId: groupMembers.groupId })
    .from(groupMembers)
    .innerJoin(leagues, eq(leagues.groupId, groupMembers.groupId))
    .where(eq(groupMembers.userId, userId));
  return row?.groupId ?? null;
}
