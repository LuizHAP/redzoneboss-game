import type { ActiveCareer } from '@endzone/league/services/career/types';

export interface VerifiedPlayer {
  authUserId: string;
  userId: string;
  // The active career's team, kept beside the career because most screens need only the team.
  teamId: string | null;
  career: ActiveCareer | null;
  /** On the invite list, so the game opens for them while it is closed to the public */
  invited: boolean;
  /** On the admin list, so the game opens for them while it is closed, like the invited */
  admin: boolean;
  /** False for an account a sign-in provider made until its owner picks a username */
  usernameChosen: boolean;
  username: string;
  /** When the account was first counted as new; the request that counts it reads it as now */
  signupCountedAt: Date;
}

export type TeamPlayer = VerifiedPlayer & { teamId: string; career: ActiveCareer };
