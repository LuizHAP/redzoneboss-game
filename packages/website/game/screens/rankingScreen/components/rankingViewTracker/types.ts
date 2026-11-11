import type { RankingBoardKind } from '@endzone/shared/types/ranking';

export interface RankingViewTrackerProps {
  board: RankingBoardKind;
  signedIn: boolean;
}
