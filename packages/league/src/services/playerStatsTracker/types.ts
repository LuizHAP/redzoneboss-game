/**
 * Types for Player Stats Tracking System
 */

export interface PlayStatUpdate {
  playerId: string;
  statType: StatType;
  value: number;
}

export type StatType =
  // Passing
  | 'passingYards'
  | 'passingTouchdowns'
  | 'interceptions'
  | 'completions'
  | 'attempts'
  // Rushing
  | 'rushingYards'
  | 'rushingTouchdowns'
  | 'carries'
  // Receiving
  | 'receivingYards'
  | 'receivingTouchdowns'
  | 'receptions'
  | 'targets'
  // Defense
  | 'tackles'
  | 'sacks'
  | 'forcedFumbles'
  | 'defensiveInterceptions'
  // Kicking
  | 'fieldGoalsMade'
  | 'fieldGoalsAttempted'
  | 'extraPointsMade'
  | 'extraPointsAttempted'
  // Punting
  | 'punts'
  | 'puntYards';

export interface PlayerSeasonStats {
  playerId: string;
  playerName: string;
  position: string;
  teamId: string;
  seasonId: string;
  gamesPlayed: number;
  // Passing
  passingYards: number;
  passingTouchdowns: number;
  interceptions: number;
  completions: number;
  attempts: number;
  // Rushing
  rushingYards: number;
  rushingTouchdowns: number;
  carries: number;
  // Receiving
  receivingYards: number;
  receivingTouchdowns: number;
  receptions: number;
  targets: number;
  // Defense
  tackles: number;
  sacks: number;
  forcedFumbles: number;
  defensiveInterceptions: number;
  // Kicking
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  extraPointsMade: number;
  extraPointsAttempted: number;
  // Punting
  punts: number;
  puntYards: number;
}

export interface TopStatLeaders {
  passingYards: PlayerSeasonStats[];
  passingTouchdowns: PlayerSeasonStats[];
  rushingYards: PlayerSeasonStats[];
  rushingTouchdowns: PlayerSeasonStats[];
  receivingYards: PlayerSeasonStats[];
  receivingTouchdowns: PlayerSeasonStats[];
  tackles: PlayerSeasonStats[];
  sacks: PlayerSeasonStats[];
  interceptions: PlayerSeasonStats[];
  fieldGoalsMade: PlayerSeasonStats[];
  extraPointsMade: PlayerSeasonStats[];
  puntYards: PlayerSeasonStats[];
}

export interface StatImpact {
  performanceRating: number; // 0-100 based on stats
  developmentBonus: number; // -3 to +3 OVR potential change
  contractValue: number; // Estimated market value based on stats
}
