import type { HubWeekRecap } from '@endzone/shared/types/hub';

export interface WeekRecapProps {
  recap: HubWeekRecap;
  teamId: string;
  open: boolean;
  onContinue: () => void;
}
