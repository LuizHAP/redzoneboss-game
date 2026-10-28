import type { ComparisonTeamInfo, HeadToHeadGame } from '../../types';

export interface RecentMeetingsProps {
  team1: ComparisonTeamInfo;
  team2: ComparisonTeamInfo;
  games: HeadToHeadGame[];
}
