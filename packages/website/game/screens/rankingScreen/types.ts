import type { RankingBoardKind, RankingPage } from '@endzone/shared/types/ranking';

export interface RankingScreenProps {
  page: RankingPage;
  board: RankingBoardKind;
  now: string;
}
