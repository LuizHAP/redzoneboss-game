export interface CreatedGroup {
  id: string;
  name: string;
  code: string;
  groupsOfAccount: number;
}

export interface JoinedGroup {
  groupId: string;
  memberCount: number;
  alreadyMember: boolean;
}
