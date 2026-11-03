import type { HubRoster } from '@endzone/shared/types/hub';

import type { RosterCounts, RosterData } from '@game/lib/roster/types';

export interface RosterScreenProps {
  roster: RosterData;
  rosterCounts: RosterCounts | null;
  payroll: Pick<HubRoster, 'payroll' | 'salaryCap' | 'salaryFloor'> | null;
}
