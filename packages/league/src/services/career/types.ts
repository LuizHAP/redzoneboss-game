export interface ActiveCareer {
  id: string;
  teamId: string;
  seasonId: string;
  /** An admin is fast-forwarding it: the owner can neither play nor advance */
  fastForwarding?: boolean;
  /** The coach was dismissed and has not taken an offer: nothing plays until then */
  dismissed?: boolean;
}

export interface BaseSeason {
  id: string;
  year: number;
  name: string;
  totalWeeks: number;
}
