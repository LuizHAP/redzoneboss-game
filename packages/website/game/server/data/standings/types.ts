import type { Game } from '@endzone/database/schema/games';
import type { TeamStats } from '@endzone/database/schema/seasons';
import type { Team } from '@endzone/database/schema/teams';

import type { GamePlay } from '../games/types';
import type { Conference, Division, TeamSummary } from '../league/types';
import type { StatLeadersRead } from '../stats/types';

import type { TeamMarkTeam } from '@game/components/team/teamMark/types';

export interface TeamStanding {
  teamId: string;
  teamName: string;
  teamCity: string;
  abbreviation: string;
  conference: Conference;
  division: Division;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number;
  conferenceRank: number;
}

export type StandingsByConference = Record<Conference, Record<Division, TeamStanding[]>>;

export interface RankedTeam extends Omit<TeamStanding, 'divisionRank' | 'conferenceRank'> {
  conferenceRank: number | null;
  rank: number;
  winPercentage: string;
  pointDifferential: number;
}

export interface GameRecordsFilter {
  seasonId: string;
  status: Game['status'] | null;
  week: number | null;
  limit: number;
  offset: number;
}

export type GameRecordTeam = Omit<TeamSummary, 'logoUrl'> & { logoUrl: string | null };

export type GameRecord = Pick<
  Game,
  | 'homeTeamId'
  | 'awayTeamId'
  | 'homeScore'
  | 'awayScore'
  | 'week'
  | 'scheduledDate'
  | 'status'
  | 'quarter'
  | 'timeRemaining'
  | 'seasonId'
> & {
  gameId: string;
  homeTeam: GameRecordTeam;
  awayTeam: GameRecordTeam;
};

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

export interface TeamDetails {
  team: Team;
  seasonStats: TeamStats[];
  aggregateStats: AggregateStats;
}

export interface TeamGame {
  id: string;
  week: number;
  status: Game['status'];
  isHomeGame: boolean;
  opponentName: string;
  opponentAbbr: string;
  opponent: TeamMarkTeam;
  teamScore: number;
  opponentScore: number;
  playCount: number;
}

export interface ComparedTeam extends Team {
  stats: TeamStats | null;
}

export interface TeamComparisonRead {
  team1: ComparedTeam;
  team2: ComparedTeam;
  headToHead: {
    team1Wins: number;
    team2Wins: number;
    ties: number;
    games: Game[];
  };
}

export interface StandingsTabData {
  standings?: StandingsByConference | null;
  rankings?: RankedTeam[];
  leaders?: StatLeadersRead | null;
  gameRecords?: { games: GameRecord[]; week: number | null; totalWeeks: number | null };
  comparison?: { teams: TeamSummary[]; result: TeamComparisonRead | null };
  team?: { details: TeamDetails | null; games: TeamGame[]; plays: GamePlay[] | null };
}
