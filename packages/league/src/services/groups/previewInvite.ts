import type { Database } from '@endzone/database/types';

import { findGroupForJoin } from './findGroupForJoin';
import type { PreviewInviteResult } from './types';
import { countMembers, isGroupMember } from '../../repositories/groups/groupMemberRows';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';

export async function previewInvite(
  db: Database,
  input: { userId: string; code: string },
  now: Date = new Date()
): Promise<PreviewInviteResult> {
  return db.transaction(async (tx) => {
    const found = await findGroupForJoin(tx, input.userId, input.code, now);
    if (found.status === 'locked') return found;
    if (found.status === 'wrong_code') return { status: 'refused', reason: 'wrong_code' };
    const { group } = found;

    if (await isGroupMember(tx, group.id, input.userId)) {
      return { status: 'already_member', groupId: group.id };
    }
    return {
      status: 'ready',
      preview: {
        name: group.name,
        memberCount: await countMembers(tx, group.id),
        ...((await selectLeagueByGroup(tx, group.id)) === null ? {} : { league: true as const }),
      },
    };
  });
}
