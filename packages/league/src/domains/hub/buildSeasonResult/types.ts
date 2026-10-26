import type { HubGame } from '@endzone/shared/types/hub';

import type { TeamStatsRow } from '../buildHubSnapshot/types';
import type { HubLeagueTeam } from '../toHubGame/types';

export interface SeasonResultInput {
  teamId: string;
  year: number;
  games: HubGame[];
  teamsById: Map<string, HubLeagueTeam>;
  teamStats: TeamStatsRow[];
}
