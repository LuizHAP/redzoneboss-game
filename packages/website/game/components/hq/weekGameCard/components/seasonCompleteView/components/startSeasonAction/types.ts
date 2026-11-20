import type { RenewalLeaving } from '@endzone/shared/types/renewal';

export interface StartSeasonActionProps {
  year: number;
  leaving?: RenewalLeaving[];
}
