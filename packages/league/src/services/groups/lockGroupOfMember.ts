import type { Group } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';

import { isGroupId } from '../../domains/groups/isGroupId/isGroupId';
import { isGroupMember } from '../../repositories/groups/groupMemberRows';
import { selectGroupByIdForUpdate } from '../../repositories/groups/groupRows';

// Null for a group that does not exist and for one the caller is not in, so the two read the same.
export async function lockGroupOfMember(
  tx: Database,
  groupId: string,
  userId: string
): Promise<Group | null> {
  if (!isGroupId(groupId)) return null;
  const group = await selectGroupByIdForUpdate(tx, groupId);
  if (group === null || !(await isGroupMember(tx, group.id, userId))) return null;
  return group;
}
