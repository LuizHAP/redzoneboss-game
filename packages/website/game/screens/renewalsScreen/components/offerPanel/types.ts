import type { RenewalRow, RenewalsPage } from '@endzone/shared/types/renewal';

export interface RenewalOfferPanelProps {
  page: RenewalsPage;
  row: RenewalRow;
  onAnswered: () => void;
}
