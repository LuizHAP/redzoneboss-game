import type { Player } from '@endzone/database/schema/players';
import type { Team } from '@endzone/database/schema/teams';

// The active players and the teams of a career's games, read once for every game that needs them.
export interface WeekRosters {
  teams: Map<string, Team>;
  activeByTeam: Map<string, Player[]>;
}
