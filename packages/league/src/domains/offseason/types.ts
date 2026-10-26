import type { RandomGeneratorInstance } from '@endzone/engine/randomGenerator';

export type Random = Pick<RandomGeneratorInstance, 'next' | 'nextInt' | 'bellCurve' | 'pick'>;

export interface RatingChangeInput {
  age: number;
  rating: number;
  // The potential ceiling the roster already shows; growth never passes it.
  ceiling: number;
  gamesPlayed: number;
}
