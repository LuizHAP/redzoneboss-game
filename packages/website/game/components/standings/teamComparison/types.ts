import type { ReactNode } from 'react';

export interface ComparisonTeamInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string | null;
}

export interface ComparisonStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number | null;
  conferenceRank: number | null;
}

export type ComparedTeam = ComparisonTeamInfo & { stats: ComparisonStats | null };

export interface HeadToHeadGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  scheduledDate: string;
  status: string;
}

export interface HeadToHead {
  team1Wins: number;
  team2Wins: number;
  ties: number;
  games: HeadToHeadGame[];
}

export interface TeamComparisonProps {
  team1: ComparedTeam | null;
  team2: ComparedTeam | null;
  headToHead: HeadToHead | null;
  isLoading?: boolean;
  picker?: ReactNode;
}
