import type { RenewalRow } from '@endzone/shared/types/renewal';

export interface ExpiringListProps {
  rows: RenewalRow[];
  selectedId: string | null;
  onSelect: (playerId: string) => void;
}
