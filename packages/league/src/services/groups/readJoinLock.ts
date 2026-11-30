import type { Database } from '@endzone/database/types';
import { JOIN_ATTEMPT_WINDOW_MINUTES } from '@endzone/shared/constants/groups';

import { joinLockout } from '../../domains/groups/joinLockout/joinLockout';
import { selectAttemptsSince } from '../../repositories/groups/joinAttemptRows';

export async function readJoinLock(
  db: Database,
  userId: string,
  now: Date = new Date()
): Promise<number | null> {
  const since = new Date(now.getTime() - JOIN_ATTEMPT_WINDOW_MINUTES * 60_000);
  const lock = joinLockout(await selectAttemptsSince(db, userId, since), now);
  return lock.locked ? lock.minutes : null;
}
