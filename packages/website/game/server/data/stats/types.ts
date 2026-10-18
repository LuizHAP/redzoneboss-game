import type {
  PlayerSeasonStats,
  TopStatLeaders,
} from '@endzone/league/services/playerStatsTracker/types';

export interface StatLeader extends PlayerSeasonStats {
  teamName: string | null;
  teamCity: string | null;
  teamAbbreviation: string | null;
  teamPrimaryColor: string | null;
  teamSecondaryColor: string | null;
  rank?: number;
}

export type StatLeadersRead = { [Category in keyof TopStatLeaders]: StatLeader[] } & {
  userTeamPlayer?: Record<string, StatLeader>;
};
