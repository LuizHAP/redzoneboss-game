import 'server-only';

import { listPlayerGroups } from '@endzone/league/services/groups/listPlayerGroups';
import type { GroupSummary } from '@endzone/shared/types/groups';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getGroupsPage(player: VerifiedPlayer): Promise<GroupSummary[]> {
  return listPlayerGroups(getDatabase(), player.userId);
}
