import { teams } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';
import { and, eq } from 'drizzle-orm';

import { buildTeamRoster } from './buildTeamRoster';
import { BASE_ROSTER, rosterOf } from '../../repositories/roster/rosterOf';
import type { RosterScope } from '../../repositories/roster/types';

/**
 * Prepares a team roster for simulation
 */
export async function prepareTeamRoster(
  db: Database,
  teamId: string,
  scope: RosterScope = BASE_ROSTER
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
  const teamPlayers = await db
    .select()
    .from(roster)
    .where(and(eq(roster.teamId, teamId), eq(roster.status, 'active')));

  if (teamPlayers.length === 0) {
    throw new Error(`No players found for team: ${teamId}`);
  }

  return buildTeamRoster(team, teamPlayers);
}
