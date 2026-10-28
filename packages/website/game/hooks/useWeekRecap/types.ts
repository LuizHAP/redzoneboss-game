import type { HubWeekRecap } from '@endzone/shared/types/hub';

export interface UseWeekRecapResult {
  recap: HubWeekRecap | null;
  open: boolean;
  close: () => void;
}
