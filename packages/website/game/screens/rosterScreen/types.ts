import type { OpenInjury } from '@endzone/league/repositories/injury/types';
import type { HubRoster } from '@endzone/shared/types/hub';

import type { RosterCounts, RosterData } from '@game/lib/roster/types';

export interface RosterScreenProps {
  roster: RosterData;
  rosterCounts: RosterCounts | null;
  hubRoster: HubRoster | null;
  injuries: Record<string, OpenInjury>;
}
