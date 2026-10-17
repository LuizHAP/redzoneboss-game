import 'server-only';

import { teams } from '@endzone/database/schema/teams';
import { eq } from 'drizzle-orm';

import { teamSummaryColumns, toTeamSummary } from '@game/server/data/league/teamSummary';
import type { TeamSummary } from '@game/server/data/league/types';
import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getMyTeam(player: VerifiedPlayer): Promise<TeamSummary | null> {
  if (player.teamId === null) {
    return null;
  }
  const [row] = await getDatabase()
    .select(teamSummaryColumns)
    .from(teams)
    .where(eq(teams.id, player.teamId))
    .limit(1);
  return row === undefined ? null : toTeamSummary(row);
}
