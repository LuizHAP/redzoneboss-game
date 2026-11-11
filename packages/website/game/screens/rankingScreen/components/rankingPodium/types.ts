import type { RankingRow } from '@endzone/shared/types/ranking';

export interface RankingPodiumProps {
  rows: RankingRow[];
  ownUserId: string | null;
}
