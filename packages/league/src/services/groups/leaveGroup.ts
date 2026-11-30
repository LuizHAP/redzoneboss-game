import type { Database } from '@endzone/database/types';

import { lockGroupOfMember } from './lockGroupOfMember';
import type { LeaveGroupResult } from './types';
import { nextOwner } from '../../domains/groups/nextOwner/nextOwner';
import { deleteMember, selectMembers } from '../../repositories/groups/groupMemberRows';
import { deleteGroup, updateGroupOwner } from '../../repositories/groups/groupRows';

export async function leaveGroup(
  db: Database,
  input: { userId: string; groupId: string }
): Promise<LeaveGroupResult> {
  return db.transaction(async (tx) => {
    const group = await lockGroupOfMember(tx, input.groupId, input.userId);
    if (group === null) return { status: 'not_member' };

    await deleteMember(tx, group.id, input.userId);
    const remaining = await selectMembers(tx, group.id);
    if (remaining.length === 0) {
      await deleteGroup(tx, group.id);
      return { status: 'left', groupDeleted: true };
    }
    if (group.ownerId === input.userId) {
      const heir = nextOwner(remaining.map(({ userId, joinedAt }) => ({ userId, joinedAt })));
      if (heir !== null) await updateGroupOwner(tx, group.id, heir);
    }
    return { status: 'left', groupDeleted: false };
  });
}
