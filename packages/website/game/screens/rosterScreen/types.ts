import type { RosterCounts, RosterData } from '@game/lib/roster/types';

export interface RosterScreenProps {
  roster: RosterData;
  rosterCounts: RosterCounts | null;
}
