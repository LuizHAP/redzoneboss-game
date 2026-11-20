import type { RenewalLeaving } from '@endzone/shared/types/renewal';

export interface PlayersLeaveDialogProps {
  open: boolean;
  leaving: RenewalLeaving[];
  year: number;
  onCancel: () => void;
  onConfirm: () => void;
}
