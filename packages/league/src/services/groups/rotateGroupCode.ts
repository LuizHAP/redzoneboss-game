import type { Database } from '@endzone/database/types';

import { lockGroupOfMember } from './lockGroupOfMember';
import type { GroupCodeDeps, RotateGroupCodeResult } from './types';
import { newGroupCode } from '../../domains/groups/groupCode/newGroupCode';
import { selectGroupByCode, updateGroupCode } from '../../repositories/groups/groupRows';

const CODE_ATTEMPTS = 5;

export async function rotateGroupCode(
  db: Database,
  input: { userId: string; groupId: string },
  deps: GroupCodeDeps = {}
): Promise<RotateGroupCodeResult> {
  const newCode = deps.newCode ?? newGroupCode;

  return db.transaction(async (tx) => {
    const group = await lockGroupOfMember(tx, input.groupId, input.userId);
    if (group === null) return { status: 'not_found' };
    if (group.ownerId !== input.userId) return { status: 'not_owner' };

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const code = newCode();
      if ((await selectGroupByCode(tx, code)) !== null) continue;
      await updateGroupCode(tx, group.id, code);
      return { status: 'rotated', code };
    }
    throw new Error(`No free group code after ${CODE_ATTEMPTS} tries`);
  });
}
