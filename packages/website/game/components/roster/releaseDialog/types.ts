import type { HubRoster } from '@endzone/shared/types/hub';

import type { Player } from '@game/lib/roster/types';

export interface ReleaseDialogProps {
  player: Player | null;
  payroll: Pick<HubRoster, 'payroll' | 'salaryCap' | 'salaryFloor'> | null;
  rosterCount: number | null;
  onClose: () => void;
}
