export interface MatchupPlayer {
  id: string;
  name: string;
  position: string;
  overallRating: number;
}

export interface MatchupResult {
  offensivePlayer: MatchupPlayer;
  defensivePlayer: MatchupPlayer;
  advantage: 'offense' | 'defense' | 'even';
  advantagePercentage: number;
  predictedWinProbability: number;
  ovrDifference: number;
}

export interface MatchupAnalysis {
  matchup: MatchupResult;
  keyFactors: string[];
  recommendation: string;
}

export type MatchupType =
  | 'QB_vs_DL'
  | 'QB_vs_LB'
  | 'QB_vs_DB'
  | 'RB_vs_DL'
  | 'RB_vs_LB'
  | 'WR_vs_DB'
  | 'TE_vs_LB'
  | 'TE_vs_DB'
  | 'OL_vs_DL'
  | 'OL_vs_LB';
