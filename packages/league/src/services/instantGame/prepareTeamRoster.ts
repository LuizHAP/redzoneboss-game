import { players, teams } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { convertToSimulationPlayer } from '@endzone/engine/roster/playerConverter';
import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';
import { and, eq } from 'drizzle-orm';

import { determineStarters } from './determineStarters';

/**
 * Prepares a team roster for simulation
 */
export async function prepareTeamRoster(
  db: Database,
  teamId: string
): Promise<SimulationTeamRoster> {
  // Get team information
  const team = await db.query.teams.findFirst({
    where: eq(teams.id, teamId),
  });

  if (!team) {
    throw new Error(`Team not found: ${teamId}`);
  }

  // Get all players for the team
  const teamPlayers = await db.query.players.findMany({
    where: and(eq(players.teamId, teamId), eq(players.status, 'active')),
  });

  if (teamPlayers.length === 0) {
    throw new Error(`No players found for team: ${teamId}`);
  }

  // Convert to simulation players
  const simPlayers: SimulationPlayer[] = teamPlayers.map((p) => convertToSimulationPlayer(p));

  // Determine starters
  const starters = determineStarters(simPlayers);

  return {
    teamId,
    teamName: team.name,
    teamCity: team.city,
    teamAbbreviation: team.abbreviation,
    ...(team.logoUrl != null ? { teamLogoUrl: team.logoUrl } : {}),
    teamPrimaryColor: team.primaryColor,
    teamSecondaryColor: team.secondaryColor,
    players: simPlayers,
    starters,
  };
}
