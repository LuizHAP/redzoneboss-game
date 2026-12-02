import 'server-only';

import { loadHubSnapshot } from '@endzone/league/services/hub/hubSnapshotService';
import { loadEmployedOffer } from '@endzone/league/services/job/employedOffer/loadEmployedOffer';

import { readAgenda } from './agenda/readAgenda';
import type { HubRead } from './types';
import { getLeagueWeek } from '../leagues/getLeagueWeek';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export async function getHub(player: TeamPlayer, recapWeek?: number): Promise<HubRead | null> {
  const db = getDatabase();
  const snapshot = await loadHubSnapshot(db, player.teamId, player.career.seasonId, recapWeek);
  if (snapshot === null) return null;
  const employedOffer =
    snapshot.season?.status === 'playoffs'
      ? await loadEmployedOffer(db, player.career.id, player.career.seasonId)
      : null;
  return {
    ...snapshot,
    employedOffer,
    agenda: await readAgenda(db, player.userId, snapshot, employedOffer),
    league: await getLeagueWeek(player),
  };
}
