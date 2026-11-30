import type { InjuryName } from '@endzone/shared/types/injury';
import type { NewsImportance, NewsType } from '@endzone/shared/types/news';

export interface NewsTeam {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
}

export interface NewsGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  overtime: boolean;
}

export interface TeamRecord {
  wins: number;
  losses: number;
  ties: number;
}

export const PERFORMANCE_STATS = [
  'passingYards',
  'rushingYards',
  'receivingYards',
  'touchdowns',
] as const;
export type PerformanceStat = (typeof PERFORMANCE_STATS)[number];

export interface PlayerGameLine extends Record<PerformanceStat, number> {
  gameId: string;
  playerId: string;
  teamId: string;
}

export type SeasonBests = Record<PerformanceStat, number>;

export interface PlayoffFacts {
  divisionWinners: Array<
    TeamRecord & {
      teamId: string;
      conference: 'AFC' | 'NFC';
      division: 'North' | 'South' | 'East' | 'West';
    }
  >;
  topSeeds: Array<TeamRecord & { teamId: string; conference: 'AFC' | 'NFC' }>;
}

export interface WeekInjury {
  id: string;
  gameId: string;
  playerId: string;
  teamId: string;
  position: string;
  name: InjuryName;
  weeksOut: number | null;
  returnWeek: number | null;
  starter: boolean;
}

export interface WeekNewsInput {
  seasonId: string;
  week: number;
  games: NewsGame[];
  // Each team's record before the week was played.
  records: Map<string, TeamRecord>;
  lines: PlayerGameLine[];
  bests: SeasonBests;
  teams: Map<string, NewsTeam>;
  players: Map<string, string>;
  // Only the week that closes the regular season has one.
  playoffFacts: PlayoffFacts | null;
  injuries: WeekInjury[];
  // The coach's team; its starters' injuries are stories at any length
  yourTeamId: string | null;
}

export interface NewsDraft {
  type: NewsType;
  importance: NewsImportance;
  title: string;
  body: string;
  teamIds: string[];
  playerIds: string[];
  gameId: string | null;
  // What the item is about inside its type, the tail of its dedupe key.
  subject: string;
  // Drafts with the same fact are one item, the more important one.
  factKey: string;
}

export interface BuiltNews {
  type: NewsType;
  importance: NewsImportance;
  title: string;
  body: string;
  teamIds: string[];
  playerIds: string[];
  gameId: string | null;
  dedupeKey: string;
}
