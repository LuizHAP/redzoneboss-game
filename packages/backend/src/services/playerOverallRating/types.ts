export interface PositionWeights {
  [attributeName: string]: number;
}

export interface OVRFormula {
  calculate(attributes: Record<string, number>): number;
}

export interface OVRCalculationResult {
  overallRating: number;
  breakdown: {
    attributeName: string;
    value: number;
    weight: number;
    contribution: number;
  }[];
}

export type Position =
  | 'QB'
  | 'RB'
  | 'FB'
  | 'WR'
  | 'TE'
  | 'LT'
  | 'LG'
  | 'C'
  | 'RG'
  | 'RT'
  | 'DE'
  | 'DT'
  | 'NT'
  | 'OLB'
  | 'ILB'
  | 'MLB'
  | 'CB'
  | 'FS'
  | 'SS'
  | 'K'
  | 'P'
  | 'LS';

export interface PlayerAttributes {
  [key: string]: number;
}

export interface OVRConfig {
  minRating: number;
  maxRating: number;
  roundToInteger: boolean;
}
