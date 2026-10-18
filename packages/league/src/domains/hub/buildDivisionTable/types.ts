import type { HubTeamRow } from '../toHubGame/types';

export interface DivisionTableInput {
  team: HubTeamRow;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}
