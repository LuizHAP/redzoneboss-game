export interface OVRCalculationResult {
  overallRating: number;
  breakdown: Array<{
    attributeName: string;
    value: number;
    weight: number;
    contribution: number;
  }>;
}

export interface MatchupAnalysis {
  matchup: {
    offensivePlayer: {
      id: string;
      name: string;
      position: string;
      overallRating: number;
    };
    defensivePlayer: {
      id: string;
      name: string;
      position: string;
      overallRating: number;
    };
    advantage: 'offense' | 'defense' | 'even';
    advantagePercentage: number;
    predictedWinProbability: number;
    ovrDifference: number;
  };
  keyFactors: string[];
  recommendation: string;
}
