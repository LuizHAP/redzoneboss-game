import type { Database } from '@endzone/database/types';
import { GROUP_MEMBER_LIMIT, GROUPS_PER_ACCOUNT_LIMIT } from '@endzone/shared/constants/groups';

import { findGroupForJoin } from './findGroupForJoin';
import type { JoinGroupResult } from './types';
import {
  countGroupsOf,
  insertMember,
  selectLeagueGroupIdOf,
  selectMembers,
} from '../../repositories/groups/groupMemberRows';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';

// Every refusal is a returned value, so the transaction commits and a wrong code's attempt stays.
export async function joinGroup(
  db: Database,
  input: { userId: string; code: string },
  now: Date = new Date()
): Promise<JoinGroupResult> {
  return db.transaction(async (tx) => {
    const found = await findGroupForJoin(tx, input.userId, input.code, now);
    if (found.status === 'locked') return found;
    if (found.status === 'wrong_code') return { status: 'refused', reason: 'wrong_code' };
    const { group } = found;

    const members = await selectMembers(tx, group.id);
    const league = (await selectLeagueByGroup(tx, group.id)) !== null;
    const leagueFlag = league ? { league: true as const } : {};
    if (members.some((member) => member.userId === input.userId)) {
      return {
        status: 'already_member',
        groupId: group.id,
        memberCount: members.length,
        ...leagueFlag,
      };
    }
    if (league && (await selectLeagueGroupIdOf(tx, input.userId)) !== null) {
      return { status: 'refused', reason: 'already_in_league' };
    }
    if ((await countGroupsOf(tx, input.userId)) >= GROUPS_PER_ACCOUNT_LIMIT) {
      return { status: 'refused', reason: 'group_limit' };
    }
    if (members.length >= GROUP_MEMBER_LIMIT) return { status: 'refused', reason: 'group_full' };

    await insertMember(tx, group.id, input.userId);
    return { status: 'joined', groupId: group.id, memberCount: members.length + 1, ...leagueFlag };
  });
}
