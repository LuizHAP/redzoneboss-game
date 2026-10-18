import type { Position } from '@endzone/league/services/playerOverallRating/types';

export interface GeneratedPlayer {
  position: Position;
  attributes: Record<string, number>;
  overallRating: number;
}

export interface AttributeRange {
  min: number;
  max: number;
}

export type PositionAttributeRanges = Record<string, AttributeRange>;
