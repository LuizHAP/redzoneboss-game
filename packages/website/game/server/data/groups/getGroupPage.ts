import 'server-only';

import { isGroupId } from '@endzone/league/domains/groups/isGroupId/isGroupId';
import { loadGroupPage } from '@endzone/league/services/groups/loadGroupPage';
import type { GroupPage } from '@endzone/shared/types/groups';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getGroupPage(
  player: VerifiedPlayer,
  groupId: string
): Promise<GroupPage | null> {
  if (!isGroupId(groupId)) return null;
  return loadGroupPage(getDatabase(), { viewerId: player.userId, groupId });
}
