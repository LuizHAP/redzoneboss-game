export type RosterNeedKind = 'week1' | 'starter' | 'backup';

export interface RosterNeed {
  position: string;
  kind: RosterNeedKind;
}

export interface WeekOneRoster {
  active: number;
  minimum: number;
  missing: string[];
}
