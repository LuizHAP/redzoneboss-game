import type { Database } from '@endzone/database/types';

import { planExpiringReleases } from '../../domains/market/planExpiringReleases/planExpiringReleases';
import type { PlayerChange } from '../../domains/offseason/planOffseason/types';
import { freePlayers } from '../../repositories/market/marketRows';

export async function releaseExpiring(
  tx: Database,
  careerId: string,
  coachTeamId: string,
  changes: PlayerChange[]
): Promise<number> {
  const ids = planExpiringReleases(changes, coachTeamId);
  await freePlayers(tx, careerId, ids);
  return ids.length;
}
