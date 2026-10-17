export interface VerifiedPlayer {
  authUserId: string;
  userId: string;
  teamId: string | null;
}

export type TeamPlayer = VerifiedPlayer & { teamId: string };
