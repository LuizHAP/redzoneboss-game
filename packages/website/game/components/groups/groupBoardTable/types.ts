import type { GroupRankingRow } from '@endzone/shared/types/groups';

export interface GroupBoardTableProps {
  rows: GroupRankingRow[];
  groupId: string;
  owner: boolean;
}
