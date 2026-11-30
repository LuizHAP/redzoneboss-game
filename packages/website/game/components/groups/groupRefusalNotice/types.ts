import type { GroupRefusalCode } from '@endzone/shared/types/groups';

export interface GroupRefusalNoticeProps {
  code: GroupRefusalCode | 'already_member';
  message: string;
  /** Where the username screen sends the person back to */
  returnUrl?: string;
  /** The group to open, for already_member */
  groupId?: string;
}
