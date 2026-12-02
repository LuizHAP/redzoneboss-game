import type { Database } from '@endzone/database/types';

import { lockGroupOfMember } from './lockGroupOfMember';
import type { RemoveMemberResult } from './types';
import {
  countMembers,
  deleteMember,
  isGroupMember,
} from '../../repositories/groups/groupMemberRows';
import { releaseLeagueSeat } from '../leagues/releaseLeagueSeat';

export async function removeMember(
  db: Database,
  input: { ownerId: string; groupId: string; memberId: string }
): Promise<RemoveMemberResult> {
  return db.transaction(async (tx) => {
    const group = await lockGroupOfMember(tx, input.groupId, input.ownerId);
    if (group === null) return { status: 'not_found' };
    if (group.ownerId !== input.ownerId) return { status: 'not_owner' };
    if (input.memberId === group.ownerId) return { status: 'is_owner' };
    if (!(await isGroupMember(tx, group.id, input.memberId))) return { status: 'not_found' };

    await releaseLeagueSeat(tx, { groupId: group.id, userId: input.memberId });
    await deleteMember(tx, group.id, input.memberId);
    return { status: 'removed', memberCount: await countMembers(tx, group.id) };
  });
}
