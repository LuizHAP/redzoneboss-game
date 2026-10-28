import type { RankedTeam } from '@game/server/data/standings/types';

export type RankingSortColumn = 'rank' | 'wins' | 'pct' | 'pf' | 'pa' | 'diff';

export interface RankingSort {
  column: RankingSortColumn;
  direction: 'asc' | 'desc';
}

export interface LeagueRankingsProps {
  rankings: RankedTeam[];
  conferenceFilter?: 'AFC' | 'NFC' | null;
  teamId?: string | undefined;
  onConferenceFilterChange?: (conference: 'AFC' | 'NFC' | null) => void;
  onTeamClick?: (teamId: string) => void;
}
