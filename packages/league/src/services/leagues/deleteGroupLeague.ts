import type { Database } from '@endzone/database/types';

import { deleteLeagueWorld } from './deleteLeagueWorld';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';

// The world goes before the group: a career row keeps a league from being deleted by the group's cascade.
export async function deleteGroupLeague(tx: Database, groupId: string): Promise<void> {
  const league = await selectLeagueByGroup(tx, groupId);
  if (league !== null) await deleteLeagueWorld(tx, league.id);
}
