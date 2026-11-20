import 'server-only';

import { loadRenewalsPage } from '@endzone/league/services/renewal/loadRenewalsPage';
import type { RenewalsPage } from '@endzone/shared/types/renewal';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export function getRenewalsPage(player: TeamPlayer): Promise<RenewalsPage | null> {
  return loadRenewalsPage(getDatabase(), {
    careerId: player.career.id,
    teamId: player.teamId,
    seasonId: player.career.seasonId,
  });
}
