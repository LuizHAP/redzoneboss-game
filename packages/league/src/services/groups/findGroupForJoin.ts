import type { Group } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';
import {
  JOIN_ATTEMPT_RETENTION_DAYS,
  JOIN_ATTEMPT_WINDOW_MINUTES,
} from '@endzone/shared/constants/groups';
import { normalizeGroupCode } from '@endzone/shared/utils/groupCode';

import { joinLockout } from '../../domains/groups/joinLockout/joinLockout';
import { selectGroupByCodeForUpdate } from '../../repositories/groups/groupRows';
import {
  deleteAttemptsBefore,
  insertAttempt,
  selectAttemptsSince,
} from '../../repositories/groups/joinAttemptRows';
import { lockGroupAccount } from '../../repositories/groups/lockGroupAccount';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export type GroupLookup =
  | { status: 'locked'; minutes: number }
  | { status: 'wrong_code' }
  | { status: 'found'; group: Group };

// Runs inside the caller's transaction: it locks the account, applies the attempt limit and counts
// a wrong code, so a join and an invite preview share one limit.
export async function findGroupForJoin(
  tx: Database,
  userId: string,
  rawCode: string,
  now: Date
): Promise<GroupLookup> {
  await lockGroupAccount(tx, userId);
  await deleteAttemptsBefore(tx, new Date(now.getTime() - JOIN_ATTEMPT_RETENTION_DAYS * DAY_MS));
  const recent = await selectAttemptsSince(
    tx,
    userId,
    new Date(now.getTime() - JOIN_ATTEMPT_WINDOW_MINUTES * MINUTE_MS)
  );
  const lock = joinLockout(recent, now);
  if (lock.locked) return { status: 'locked', minutes: lock.minutes };

  const code = normalizeGroupCode(rawCode);
  const group = code === null ? null : await selectGroupByCodeForUpdate(tx, code);
  if (group === null) {
    await insertAttempt(tx, userId, now);
    return { status: 'wrong_code' };
  }
  return { status: 'found', group };
}
