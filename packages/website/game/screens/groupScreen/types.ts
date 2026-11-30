import type { GroupPage } from '@endzone/shared/types/groups';
import type { RankingBoardKind } from '@endzone/shared/types/ranking';

export interface GroupScreenProps {
  page: GroupPage;
  board: RankingBoardKind;
  now: string;
}
