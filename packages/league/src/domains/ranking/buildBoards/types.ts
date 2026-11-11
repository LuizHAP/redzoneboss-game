import type { HubTeamSummary } from '@endzone/shared/types/hub';

/** The points of one user in one season and one calendar week (Monday UTC) */
export interface PointBucket {
  userId: string;
  seasonId: string;
  weekStart: string;
  points: number;
  /** When the last of those games was recorded */
  lastAt: string;
}

export interface RankedUser {
  username: string;
  team: HubTeamSummary | null;
}
