import type { RankingRow } from '@endzone/shared/types/ranking';

export interface RankingTableProps {
  rows: RankingRow[];
  ownUserId: string | null;
}
