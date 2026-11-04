import type { TeamMarkTeam } from '@game/components/team/teamMark/types';
import type { GamePlay } from '@game/server/data/games/types';

export interface TeamInfo {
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

export interface SeasonStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number | null;
  conferenceRank: number | null;
}

export interface AggregateStats {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  turnovers: number;
  firstDowns: number;
  thirdDownConversions: number;
  thirdDownAttempts: number;
  penalties: number;
  penaltyYards: number;
  gamesPlayed: number;
}

export interface TeamGame {
  id: string;
  week: number;
  status: string;
  isHomeGame: boolean;
  opponentName: string;
  opponentAbbr: string;
  opponent: TeamMarkTeam;
  teamScore: number;
  opponentScore: number;
  playCount: number;
}

export interface TeamStatisticsProps {
  team: TeamInfo | null;
  seasonStats: SeasonStats[] | null;
  aggregateStats: AggregateStats | null;
  games?: TeamGame[];
  isLoading?: boolean;
  plays?: GamePlay[] | null;
  selectedGameId?: string | null;
  isLoadingPlays?: boolean;
  onGameSelect?: (gameId: string | null) => void;
}
