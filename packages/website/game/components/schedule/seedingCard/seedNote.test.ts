import { describe, expect, it } from 'vitest';

import { seedNote } from './seedNote';
import type { SeedingTeam } from './types';

const seeding = ['PIT', 'HOU', 'NYJ', 'KC', 'IND', 'BAL', 'CLE'].map(
  (abbreviation, index) => ({ abbreviation, seed: index + 1 }) as SeedingTeam
);

describe('seedNote', () => {
  it.each([
    [1, 'Bye'],
    [2, 'vs 7 CLE'],
    [3, 'vs 6 BAL'],
    [4, 'vs 5 IND'],
    [5, ''],
    [7, ''],
  ])('gives seed %i "%s" in the Wild Card round', (seed, note) => {
    expect(seedNote(seed, seeding)).toBe(note);
  });
});
