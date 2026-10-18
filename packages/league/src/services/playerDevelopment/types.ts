/**
 * Player Development Types
 */

export interface DevelopmentResult {
  playerId: string;
  playerName: string;
  position: string;
  oldOVR: number;
  newOVR: number;
  ovrChange: number;
  performanceRating: number;
  gamesPlayed: number;
  reason: string;
}

export interface SeasonDevelopmentSummary {
  seasonId: string;
  playersProcessed: number;
  playersImproved: number;
  playersDeclined: number;
  playersStagnant: number;
  results: DevelopmentResult[];
}

export interface AttributeChange {
  attribute: string;
  oldValue: number;
  newValue: number;
  change: number;
}

export interface DevelopmentPrediction {
  year: number;
  age: number;
  experience: number;
  projectedOVR: number;
  developmentStage: string;
  stage: string;
  confidence: number;
}

export interface PotentialAnalysis {
  currentOVR: number;
  potentialCeiling: number;
  potentialGrade: string;
  yearsToPeak: number;
  developmentRisk: number;
}

export interface DevelopmentPlayer {
  id: string;
  name: string;
  position: string;
  age: number;
  overallRating: number;
  experience: number;
  attributes?: Record<string, number>;
}

export interface SeasonPerformance {
  gamesPlayed: number;
  statPerformance: number;
  teamSuccess: number;
}
