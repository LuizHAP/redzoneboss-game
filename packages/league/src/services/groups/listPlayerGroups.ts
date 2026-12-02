import type { Database } from '@endzone/database/types';
import type { GroupSummary } from '@endzone/shared/types/groups';

import { buildGroupBoards } from '../../domains/groups/buildGroupBoards/buildGroupBoards';
import {
  selectMembersOfGroups,
  selectMembershipsOf,
} from '../../repositories/groups/groupMemberRows';
import { readGroupPointBuckets } from '../../repositories/groups/groupPointBuckets';
import { selectLeagueGroupIds } from '../../repositories/leagues/leagueRows';
import { readRankedUsers } from '../../repositories/ranking/rankingRows';

// The number of reads does not depend on how many groups the account is in.
export async function listPlayerGroups(
  db: Database,
  userId: string,
  now: Date = new Date()
): Promise<GroupSummary[]> {
  const memberships = await selectMembershipsOf(db, userId);
  if (memberships.length === 0) return [];
  const members = await selectMembersOfGroups(
    db,
    memberships.map(({ group }) => group.id)
  );
  const listed = [...new Set(members.filter((member) => !member.isAdmin).map((m) => m.userId))];
  const buckets = await readGroupPointBuckets(db, listed);
  const users = await readRankedUsers(db, listed);
  const leagueGroups = await selectLeagueGroupIds(
    db,
    memberships.map(({ group }) => group.id)
  );

  return memberships.map(({ group }) => {
    const inGroup = members.filter((member) => member.groupId === group.id);
    const ids = new Set(inGroup.map((member) => member.userId));
    const { week } = buildGroupBoards(
      {
        buckets,
        users: new Map([...users].filter(([id]) => ids.has(id))),
        ownerId: group.ownerId,
        viewerId: userId,
      },
      now
    );
    return {
      id: group.id,
      name: group.name,
      isOwner: group.ownerId === userId,
      memberCount: ids.size,
      weekPosition: week.rows.find((row) => row.isMe)?.position ?? null,
      ...(leagueGroups.has(group.id) ? { league: true as const } : {}),
    };
  });
}
