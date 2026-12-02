import type { GroupInvitePreview } from '@endzone/shared/types/groups';

export type CreateGroupResult =
  | {
      status: 'created';
      group: { id: string; name: string; code: string };
      groupsOfAccount: number;
    }
  | { status: 'refused'; reason: 'group_limit' };

export type JoinGroupResult =
  | {
      status: 'joined' | 'already_member';
      groupId: string;
      memberCount: number;
      league?: true;
    }
  | {
      status: 'refused';
      reason: 'wrong_code' | 'group_full' | 'group_limit' | 'already_in_league';
    }
  | { status: 'locked'; minutes: number };

export type PreviewInviteResult =
  | { status: 'ready'; preview: GroupInvitePreview }
  | { status: 'already_member'; groupId: string }
  | { status: 'refused'; reason: 'wrong_code' }
  | { status: 'locked'; minutes: number };

export type LeaveGroupResult = { status: 'left'; groupDeleted: boolean } | { status: 'not_member' };

export type RemoveMemberResult =
  | { status: 'removed'; memberCount: number }
  | { status: 'not_found' | 'not_owner' | 'is_owner' };

export type RotateGroupCodeResult =
  | { status: 'rotated'; code: string }
  | { status: 'not_found' | 'not_owner' };

export interface GroupCodeDeps {
  newCode?: () => string;
}
