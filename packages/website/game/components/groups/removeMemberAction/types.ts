import type { GroupRankingRow } from '@endzone/shared/types/groups';

export interface RemoveMemberActionProps {
  groupId: string;
  member: GroupRankingRow;
  onDone(): void;
}
