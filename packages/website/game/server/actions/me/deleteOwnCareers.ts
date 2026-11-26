import 'server-only';

import { deleteCareers } from '@endzone/league/services/career/deleteCareers';
import type { ActiveCareer } from '@endzone/league/services/career/types';

import { ActionRefusal } from '../actionRefusal';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export function requireAdminWithCareer(
  player: VerifiedPlayer
): asserts player is VerifiedPlayer & { career: ActiveCareer } {
  if (!player.admin) {
    throw new ActionRefusal('not_allowed', 'Only an admin can delete their career');
  }
  if (player.career === null) {
    throw new ActionRefusal('not_allowed', 'There is no career to restart');
  }
}

export async function deleteOwnCareers(
  player: VerifiedPlayer,
  tool: 'restart' | 'change_team'
): Promise<null> {
  requireAdminWithCareer(player);
  const deleted = await deleteCareers(getDatabase(), player.userId);
  if (deleted.active !== null) {
    captureServerEvent(player, 'admin_career_restarted', {
      tool,
      career_id: deleted.active.careerId,
      team_id: deleted.active.teamId,
      careers_deleted: deleted.careersDeleted,
      from_year: deleted.active.year,
      from_week: deleted.active.week,
    });
  }
  return null;
}
