import type { SeasonStats, TeamInfo } from '../../types';

export interface TeamHeaderProps {
  team: TeamInfo;
  season: SeasonStats | null;
  gamesPlayed: number;
}
