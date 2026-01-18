export interface DevelopmentPlayer {
  id: string;
  name: string;
  position: string;
  age: number;
  overallRating: number;
  experience: number;
  attributes: Record<string, number>;
}

export interface DevelopmentResult {
  playerId: string;
  oldOVR: number;
  newOVR: number;
  change: number;
  attributeChanges: AttributeChange[];
  developmentStage: DevelopmentStage;
}

export interface AttributeChange {
  attribute: string;
  oldValue: number;
  newValue: number;
  change: number;
}

export type DevelopmentStage =
  | 'rookie'
  | 'developing'
  | 'prime'
  | 'veteran'
  | 'declining';

export interface DevelopmentConfig {
  minAttributeChange: number;
  maxAttributeChange: number;
  primeAgeStart: number;
  primeAgeEnd: number;
  declineAgeStart: number;
  performanceImpactMultiplier: number;
}

export interface SeasonPerformance {
  gamesPlayed: number;
  statPerformance: number;
  teamSuccess: number;
}

export interface DevelopmentCurve {
  stage: DevelopmentStage;
  growthPotential: number;
  declineRate: number;
  volatility: number;
}
