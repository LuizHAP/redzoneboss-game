import 'server-only';

import { loadEmployedOffer } from '@endzone/league/services/job/employedOffer/loadEmployedOffer';
import type { EmployedOfferView } from '@endzone/shared/types/job';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export async function getEmployedOffer(player: TeamPlayer): Promise<EmployedOfferView | null> {
  return loadEmployedOffer(getDatabase(), player.career.id, player.career.seasonId);
}
