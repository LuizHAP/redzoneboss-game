import type { Database } from '@endzone/database/types';
import { GROUPS_PER_ACCOUNT_LIMIT } from '@endzone/shared/constants/groups';
import { cleanGroupName } from '@endzone/shared/utils/groupName';

import type { CreateGroupResult, GroupCodeDeps } from './types';
import { newGroupCode } from '../../domains/groups/groupCode/newGroupCode';
import { BadRequestError } from '../../errors/apiError';
import { countGroupsOf, insertMember } from '../../repositories/groups/groupMemberRows';
import { insertGroup } from '../../repositories/groups/groupRows';
import { lockGroupAccount } from '../../repositories/groups/lockGroupAccount';

const CODE_ATTEMPTS = 5;

export async function createGroup(
  db: Database,
  input: { userId: string; name: string },
  deps: GroupCodeDeps = {}
): Promise<CreateGroupResult> {
  const name = cleanGroupName(input.name);
  if (name === null) throw BadRequestError('The group name must have 3 to 30 characters');
  const newCode = deps.newCode ?? newGroupCode;

  return db.transaction(async (tx) => {
    await lockGroupAccount(tx, input.userId);
    const current = await countGroupsOf(tx, input.userId);
    if (current >= GROUPS_PER_ACCOUNT_LIMIT) return { status: 'refused', reason: 'group_limit' };

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const group = await insertGroup(tx, { name, code: newCode(), ownerId: input.userId });
      if (group === null) continue;
      await insertMember(tx, group.id, input.userId);
      return {
        status: 'created',
        group: { id: group.id, name: group.name, code: group.code },
        groupsOfAccount: current + 1,
      };
    }
    throw new Error(`No free group code after ${CODE_ATTEMPTS} tries`);
  });
}
