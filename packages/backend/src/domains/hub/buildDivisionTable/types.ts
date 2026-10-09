import type { HubTeamRow } from '@/domains/hub/toHubGame/types';

export interface DivisionTableInput {
  team: HubTeamRow;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}
