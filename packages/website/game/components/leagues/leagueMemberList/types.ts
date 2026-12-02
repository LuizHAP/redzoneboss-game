import type { LeagueClubView, LeagueSeatView } from '@endzone/shared/types/leagues';

export interface LeagueMemberListProps {
  seats: LeagueSeatView[];
  clubs: LeagueClubView[];
  showReady: boolean;
}
