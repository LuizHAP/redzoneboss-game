import type {
  DevelopmentPrediction,
  PotentialAnalysis,
} from '@endzone/league/services/playerDevelopment/types';
import type { OVRCalculationResult } from '@endzone/league/services/playerOverallRating/types';

export interface PlayerPotentialRead {
  currentOVR: number;
  potential: PotentialAnalysis;
  roomToGrow: number;
}

export interface PlayerDevelopmentRead {
  breakdown: OVRCalculationResult;
  predictions: DevelopmentPrediction[];
  potential: PlayerPotentialRead;
}
