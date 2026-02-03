import type { Team } from '@/db/schema/teams';
import type { TeamStats } from '@/db/schema/seasons';

export type Conference = 'AFC' | 'NFC';
export type Division = 'North' | 'South' | 'East' | 'West';

/**
 * Division standing with team info and ranking
 */
export interface DivisionStanding {
  team: Team;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number;
  winPercentage: number;
}

/**
 * Conference standing extended from division standing
 */
export interface ConferenceStanding extends DivisionStanding {
  conferenceRank: number;
}

/**
 * Playoff seed with conference standing info
 */
export interface PlayoffSeed extends ConferenceStanding {
  seed: number;
  isDivisionWinner: boolean;
}

/**
 * Tiebreaker result
 */
export interface TiebreakerResult {
  winner: Team | null;
  reason: string;
}

/**
 * Standings calculation options
 */
export interface StandingsOptions {
  seasonId: string;
  includePlayoffs?: boolean;
}
