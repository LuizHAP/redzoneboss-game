import type { Database } from '@endzone/database/types';
import type { GroupPage } from '@endzone/shared/types/groups';

import { buildGroupBoards } from '../../domains/groups/buildGroupBoards/buildGroupBoards';
import { isGroupId } from '../../domains/groups/isGroupId/isGroupId';
import { isGroupMember, selectMembers } from '../../repositories/groups/groupMemberRows';
import { readGroupPointBuckets } from '../../repositories/groups/groupPointBuckets';
import { selectGroupById } from '../../repositories/groups/groupRows';
import { readRankedUsers } from '../../repositories/ranking/rankingRows';

// Reads nothing but the membership for an account that is not in the group, so the answer is the
// same for a group that does not exist and one that is not theirs.
export async function loadGroupPage(
  db: Database,
  input: { viewerId: string; groupId: string },
  now: Date = new Date()
): Promise<GroupPage | null> {
  if (!isGroupId(input.groupId)) return null;
  if (!(await isGroupMember(db, input.groupId, input.viewerId))) return null;
  const group = await selectGroupById(db, input.groupId);
  if (group === null) return null;

  const members = await selectMembers(db, group.id);
  const listed = members.filter((member) => !member.isAdmin).map((member) => member.userId);
  const [buckets, users] = await Promise.all([
    readGroupPointBuckets(db, listed),
    readRankedUsers(db, listed),
  ]);

  return {
    group: {
      id: group.id,
      name: group.name,
      code: group.code,
      ownerUsername: members.find((member) => member.userId === group.ownerId)?.username ?? '',
      isOwner: group.ownerId === input.viewerId,
      memberCount: members.length,
    },
    boards: buildGroupBoards(
      { buckets, users, ownerId: group.ownerId, viewerId: input.viewerId },
      now
    ),
  };
}
