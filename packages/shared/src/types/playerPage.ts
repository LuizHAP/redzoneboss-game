import type { HubTeamSummary } from './hub';
import type { NewsImportance, NewsType } from './news';

export const LEADER_CATEGORIES = [
  'passingYards',
  'passingTouchdowns',
  'rushingYards',
  'rushingTouchdowns',
  'receivingYards',
  'receivingTouchdowns',
  'tackles',
  'sacks',
  'interceptions',
  'fieldGoalsMade',
  'extraPointsMade',
  'puntYards',
] as const;
export type LeaderCategory = (typeof LEADER_CATEGORIES)[number];

export interface PlayerStatLine {
  gamesPlayed: number;
  attempts: number;
  completions: number;
  passingYards: number;
  passingTouchdowns: number;
  interceptions: number;
  carries: number;
  rushingYards: number;
  rushingTouchdowns: number;
  targets: number;
  receptions: number;
  receivingYards: number;
  receivingTouchdowns: number;
  tackles: number;
  sacks: number;
  forcedFumbles: number;
  defensiveInterceptions: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  extraPointsMade: number;
  extraPointsAttempted: number;
  punts: number;
  puntYards: number;
}

/** A player's place in one leader category, out of the players with that stat this season */
export interface PlayerLeaderRank {
  category: LeaderCategory;
  value: number;
  rank: number;
  ranked: number;
  leader: { id: string; name: string; value: number };
}

export interface PlayerPageNews {
  id: string;
  week: number;
  type: NewsType;
  importance: NewsImportance;
  title: string;
  body: string;
  teams: HubTeamSummary[];
}

export interface PlayerPage {
  player: {
    id: string;
    firstName: string;
    lastName: string;
    number: number;
    position: string;
    age: number;
    experience: number;
    college: string;
    photoUrl: string | null;
  };
  team: HubTeamSummary | null;
  seasonYear: number;
  /** Null until the player has a stat line this season */
  stats: PlayerStatLine | null;
  ranks: PlayerLeaderRank[];
  news: PlayerPageNews[];
}
