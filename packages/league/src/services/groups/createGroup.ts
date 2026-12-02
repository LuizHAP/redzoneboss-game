import type { Database } from '@endzone/database/types';

import { createGroupIn } from './createGroupIn';
import type { CreateGroupResult, GroupCodeDeps } from './types';

export async function createGroup(
  db: Database,
  input: { userId: string; name: string },
  deps: GroupCodeDeps = {}
): Promise<CreateGroupResult> {
  return db.transaction((tx) => createGroupIn(tx, input, deps));
}
