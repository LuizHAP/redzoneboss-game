import 'server-only';

import { loadDraftBlock } from '@endzone/league/services/draft/loadDraftBlock';
import type { DraftBlockData } from '@endzone/shared/types/draft';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export function getDraftBlock(player: TeamPlayer): Promise<DraftBlockData | null> {
  return loadDraftBlock(getDatabase(), {
    careerId: player.career.id,
    teamId: player.teamId,
    seasonId: player.career.seasonId,
  });
}
