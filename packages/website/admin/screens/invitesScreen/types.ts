import type { InviteTotals } from '@admin/lib/inviteTotals';
import type { InviteRow } from '@admin/lib/types';

export interface InvitesScreenProps {
  rows: InviteRow[];
  totals: InviteTotals;
  /** With the game open to everyone, revoking changes nothing until it closes again */
  gameOpen: boolean;
}
