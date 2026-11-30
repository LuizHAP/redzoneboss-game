import 'server-only';

import { readJoinLock } from '@endzone/league/services/groups/readJoinLock';
import { normalizeGroupCode } from '@endzone/shared/utils/groupCode';

import type { JoinPage } from './types';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getJoinPage(player: VerifiedPlayer, rawCode: string): Promise<JoinPage> {
  return {
    code: normalizeGroupCode(rawCode) ?? '',
    lockedMinutes: await readJoinLock(getDatabase(), player.userId),
  };
}
