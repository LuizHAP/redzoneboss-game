/** Who an event is about: the account, and what the dashboards break it down or filter by. */
export interface AnalyticsPerson {
  authUserId: string;
  admin?: boolean;
  invited?: boolean;
  teamId?: string | null;
}
