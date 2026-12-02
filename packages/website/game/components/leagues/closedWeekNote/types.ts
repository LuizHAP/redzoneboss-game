import type { LeagueSeatView, LeagueWeekView } from '@endzone/shared/types/leagues';

export interface ClosedWeekNoteProps {
  close: LeagueWeekView['lastClose'];
  seats: LeagueSeatView[];
}
