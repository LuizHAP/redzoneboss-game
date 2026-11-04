import type { NewPlayer } from '@endzone/database/schema/schema';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';

import type { GamePosition } from './types';

import { generateAllPlayers } from '@/db/seeds/data/players';

// The seed of the roster the simulation's reference bands were measured on
// (20261007122718_reference_data.sql).
export const GENERATED_ROSTER_SEED = 20261007;

export function seededGeneratedPlayers(): NewPlayer[] {
  const rng = createRandomGenerator(GENERATED_ROSTER_SEED);
  const original = Math.random;
  Math.random = () => rng.next();
  try {
    return generateAllPlayers();
  } finally {
    Math.random = original;
  }
}

export function generatedRatings(): Map<GamePosition, number[]> {
  const ratings = new Map<GamePosition, number[]>();
  for (const player of seededGeneratedPlayers()) {
    const position = player.position as GamePosition;
    ratings.set(position, [...(ratings.get(position) ?? []), player.overallRating]);
  }
  for (const values of ratings.values()) values.sort((a, b) => b - a);
  return ratings;
}
