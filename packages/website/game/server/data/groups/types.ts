import type { GroupInvitePreview } from '@endzone/shared/types/groups';

export interface JoinPage {
  code: string;
  lockedMinutes: number | null;
}

export type InviteView =
  | { kind: 'visitor'; joinPath: string }
  | { kind: 'closed' }
  | { kind: 'username_not_chosen'; joinPath: string }
  | { kind: 'ready'; code: string; username: string; preview: GroupInvitePreview }
  | { kind: 'already_member'; groupId: string }
  | { kind: 'wrong_code' }
  | { kind: 'locked'; minutes: number };
