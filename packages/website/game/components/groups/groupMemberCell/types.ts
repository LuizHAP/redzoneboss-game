import type { GroupRankingRow } from '@endzone/shared/types/groups';

export interface GroupMemberCellProps {
  row: GroupRankingRow;
  /** Break long names onto a second line instead of cutting them, for a table with less room */
  wrap?: boolean;
}
