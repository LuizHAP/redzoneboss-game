import { teams } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';
import { and, eq, notInArray } from 'drizzle-orm';

import { buildTeamRoster } from './buildTeamRoster';
import { openInjuredPlayerIds } from '../../repositories/injury/injuryRows';
import { BASE_ROSTER, rosterOf } from '../../repositories/roster/rosterOf';
import type { RosterScope } from '../../repositories/roster/types';

/**
 * Prepares a team roster for simulation
 */
export async function prepareTeamRoster(
  db: Database,
  teamId: string,
  scope: RosterScope = BASE_ROSTER,
  injuredIds?: Set<string>
): Promise<SimulationTeamRoster> {
  // Get team information
  const team = await db.query.teams.findFirst({
    where: eq(teams.id, teamId),
  });

  if (!team) {
    throw new Error(`Team not found: ${teamId}`);
  }

  // Get all players for the team
  const roster = rosterOf(db, scope);
  const injured =
    injuredIds ??
    (scope.careerId === null ? new Set<string>() : await openInjuredPlayerIds(db, scope.careerId));
  const teamPlayers = await db
    .select()
    .from(roster)
    .where(
      and(
        eq(roster.teamId, teamId),
        eq(roster.status, 'active'),
        injured.size === 0 ? undefined : notInArray(roster.id, [...injured])
      )
    );

  if (teamPlayers.length === 0) {
    throw new Error(`No players found for team: ${teamId}`);
  }

  return buildTeamRoster(team, teamPlayers);
}
