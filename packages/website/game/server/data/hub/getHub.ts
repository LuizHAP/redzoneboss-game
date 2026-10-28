import 'server-only';

import { loadHubSnapshot } from '@endzone/league/services/hub/hubSnapshotService';
import type { HubSnapshot } from '@endzone/shared/types/hub';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export async function getHub(player: TeamPlayer, recapWeek?: number): Promise<HubSnapshot | null> {
  return loadHubSnapshot(getDatabase(), player.teamId, player.career.seasonId, recapWeek);
}
