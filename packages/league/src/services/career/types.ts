export interface ActiveCareer {
  id: string;
  teamId: string;
  seasonId: string;
  /** An admin is fast-forwarding it: the owner can neither play nor advance */
  fastForwarding?: boolean;
}

export interface BaseSeason {
  id: string;
  year: number;
  name: string;
  totalWeeks: number;
}
