import type { GroupInvitePreview } from '@endzone/shared/types/groups';

export interface MemberInviteProps {
  code: string;
  preview: GroupInvitePreview;
  username: string;
}
