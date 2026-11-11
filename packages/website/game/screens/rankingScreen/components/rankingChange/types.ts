import type { RankingRow } from '@endzone/shared/types/ranking';

export interface RankingChangeProps {
  change: RankingRow['change'];
  className?: string;
}
