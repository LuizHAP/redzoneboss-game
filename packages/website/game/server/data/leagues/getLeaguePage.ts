import 'server-only';

import { isGroupId } from '@endzone/league/domains/groups/isGroupId/isGroupId';
import { loadLeaguePage } from '@endzone/league/services/leagues/loadLeaguePage';
import type { LeagueView } from '@endzone/shared/types/leagues';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getLeaguePage(
  player: VerifiedPlayer,
  groupId: string
): Promise<LeagueView | null> {
  if (!isGroupId(groupId)) return null;
  return loadLeaguePage(getDatabase(), { userId: player.userId, groupId });
}
