import type { Database } from '@endzone/database/types';

import { deleteLeagueWorld } from './deleteLeagueWorld';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';
import { countSeats, deleteSeat } from '../../repositories/leagues/leagueSeatRows';

// The club goes back to the AI with its record and roster as they stand. When it was the last
// human of a running league, the league and its world go with it.
export async function releaseLeagueSeat(
  tx: Database,
  input: { groupId: string; userId: string }
): Promise<{ released: boolean; worldDeleted: boolean }> {
  const league = await selectLeagueByGroup(tx, input.groupId);
  if (league === null) return { released: false, worldDeleted: false };
  const released = await deleteSeat(tx, { leagueId: league.id, userId: input.userId });
  if (!released || league.status === 'lobby') return { released, worldDeleted: false };
  if ((await countSeats(tx, league.id)) > 0) return { released, worldDeleted: false };
  await deleteLeagueWorld(tx, league.id);
  return { released, worldDeleted: true };
}
