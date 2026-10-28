import type { RosterFiltersState } from '@game/lib/roster/rosterFilterOptions';

export interface RosterFiltersProps {
  filters: RosterFiltersState;
  onFiltersChange: (filters: RosterFiltersState) => void;
  playerCount: number;
  totalCount: number;
}
