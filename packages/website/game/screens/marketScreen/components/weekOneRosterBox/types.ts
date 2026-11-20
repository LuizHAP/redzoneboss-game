import type { MarketFilters } from '@endzone/shared/types/market';
import type { RosterNeed, WeekOneRoster } from '@endzone/shared/types/rosterNeeds';

export interface WeekOneRosterBoxProps {
  weekOne: WeekOneRoster;
  needs: RosterNeed[];
  filters: MarketFilters;
}
