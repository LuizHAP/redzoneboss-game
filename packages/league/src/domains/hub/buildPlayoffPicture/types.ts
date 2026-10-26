import type { PlayoffRound } from '@endzone/shared/types/season';

import type { TeamStatsRow } from '../buildHubSnapshot/types';
import type { HubLeagueTeam } from '../toHubGame/types';

export interface PlayoffPictureInput {
  teamId: string;
  round: PlayoffRound;
  teamsById: Map<string, HubLeagueTeam>;
  teamStats: TeamStatsRow[];
}
