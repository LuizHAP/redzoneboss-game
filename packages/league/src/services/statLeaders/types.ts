import type { LeaderCategory } from '@endzone/shared/types/playerPage';

export interface LeaderEntry {
  playerId: string;
  firstName: string;
  lastName: string;
  position: string;
  teamId: string | null;
  photoUrl: string | null;
  gamesPlayed: number;
  value: number;
  /** Null only on the added row of the coach's player who has no stat row */
  rank: number | null;
}

export interface LeaderTeam {
  city: string;
  name: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

export interface StatLeaders {
  category: LeaderCategory;
  rows: LeaderEntry[];
  teams: Record<string, LeaderTeam>;
  ownPlayerId: string | null;
}
