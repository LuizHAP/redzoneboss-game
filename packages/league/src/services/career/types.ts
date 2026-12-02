export interface ActiveCareer {
  id: string;
  teamId: string;
  seasonId: string;
  /** An admin is fast-forwarding it: the owner can neither play nor advance */
  fastForwarding?: boolean;
  /** The coach was dismissed and has not taken an offer: nothing plays until then */
  dismissed?: boolean;
  /** Set when the world is a friends league's shared one */
  league?: { id: string; groupId: string; deadlineAt: string | null };
}

export type WorldOwner = { userId: string; teamId: string } | { leagueId: string; teamId: string };

export interface BaseSeason {
  id: string;
  year: number;
  name: string;
  totalWeeks: number;
}

export interface DeletedCareers {
  careersDeleted: number;
  /** The active career as it was before the delete; null when the user had only ended ones */
  active: { careerId: string; teamId: string; year: number; week: number } | null;
}

export interface ChooseCareerTeamOptions {
  limited?: boolean;
  now?: Date;
}

export type CareerLimitScope = 'account' | 'game';

export interface CareerLimitHit {
  scope: CareerLimitScope;
  /** When a pick would pass again: the oldest counted start plus the window. */
  retryAt: Date;
}
