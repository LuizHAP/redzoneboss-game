import type { HubTeamSummary } from './hub';
import type { RankingBoardKind } from './ranking';

export type GroupRefusalCode =
  | 'wrong_code'
  | 'group_full'
  | 'locked'
  | 'group_limit'
  | 'username_not_chosen'
  | 'not_found'
  | 'not_owner'
  | 'is_owner';

export interface GroupSummary {
  id: string;
  name: string;
  isOwner: boolean;
  memberCount: number;
  /** The viewer's place on the week board; null when they are not listed (an admin account) */
  weekPosition: number | null;
  /** Present only for the group of a friends league */
  league?: true;
}

export interface GroupRankingRow {
  position: number;
  /** Places gained or lost; 'new' when not on the earlier board; 0 for a member with 0 points */
  change: number | 'new';
  username: string;
  team: HubTeamSummary | null;
  points: number;
  isMe: boolean;
  isOwner: boolean;
  /** The member's account id, only in the owner's view and never on the owner's own row */
  memberId: string | null;
}

export interface GroupRankingBoard {
  kind: RankingBoardKind;
  rows: GroupRankingRow[];
  startsAt: string | null;
  resetsAt: string | null;
}

export interface GroupPage {
  group: {
    id: string;
    name: string;
    code: string;
    ownerUsername: string;
    isOwner: boolean;
    memberCount: number;
  };
  boards: Record<RankingBoardKind, GroupRankingBoard>;
}

export interface GroupInvitePreview {
  name: string;
  memberCount: number;
  /** Present only for the group of a friends league */
  league?: true;
}
