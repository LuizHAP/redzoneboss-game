import type { Player } from '@endzone/database/schema/players';
import type { Team } from '@endzone/database/schema/teams';
import { startersWithout } from '@endzone/engine/injuries/startersWithout/startersWithout';
import { convertToSimulationPlayer } from '@endzone/engine/roster/playerConverter';
import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { determineStarters } from './determineStarters';

export function buildTeamRoster(team: Team, teamPlayers: Player[]): SimulationTeamRoster {
  if (teamPlayers.length === 0) {
    throw new Error(`No players found for team: ${team.id}`);
  }
  const simPlayers: SimulationPlayer[] = teamPlayers.map((p) => convertToSimulationPlayer(p));
  const roster: SimulationTeamRoster = {
    teamId: team.id,
    teamName: team.name,
    teamCity: team.city,
    teamAbbreviation: team.abbreviation,
    ...(team.logoUrl != null ? { teamLogoUrl: team.logoUrl } : {}),
    teamPrimaryColor: team.primaryColor,
    teamSecondaryColor: team.secondaryColor,
    players: simPlayers,
    starters: determineStarters(simPlayers),
  };
  // A position with nobody left, every quarterback hurt for one, is filled by a fitting player
  // instead of left empty, which a pass play cannot resolve.
  const hasHole = Object.values({
    ...roster.starters.offense,
    ...roster.starters.defense,
  }).includes('');
  return hasHole ? { ...roster, starters: startersWithout(roster) } : roster;
}
