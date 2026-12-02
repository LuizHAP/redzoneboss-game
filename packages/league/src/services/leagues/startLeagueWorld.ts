import type { Database } from '@endzone/database/types';
import { v4 as uuidv4 } from 'uuid';

import { createWorldRows } from '../career/createWorldRows';

// The world's own club is the owner's only to give the career row a team: nothing reads it as a
// human's club, the seats do.
export async function startLeagueWorld(
  tx: Database,
  input: { leagueId: string; teamId: string }
): Promise<{ careerId: string; seasonId: string }> {
  const careerId = uuidv4();
  const seasonId = uuidv4();
  await createWorldRows(tx, {
    careerId,
    seasonId,
    owner: { leagueId: input.leagueId, teamId: input.teamId },
  });
  return { careerId, seasonId };
}
