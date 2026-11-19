import 'server-only';

import { loadDraftPage } from '@endzone/league/services/draft/loadDraftPage';
import type { DraftPageData } from '@endzone/shared/types/draft';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export function getDraftPage(player: TeamPlayer): Promise<DraftPageData | null> {
  return loadDraftPage(getDatabase(), {
    careerId: player.career.id,
    teamId: player.teamId,
    seasonId: player.career.seasonId,
  });
}
