import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { Player } from '@endzone/shared/types/player';
import { describe, expect, it } from 'vitest';

import { ratingChange } from './ratingChange';
import { PlayerDevelopmentService } from '../../../services/playerDevelopment/playerDevelopment';

const POSITIONS = ['QB', 'RB', 'WR', 'TE', 'LT', 'DE', 'DT', 'OLB', 'CB', 'FS', 'K'];
const potential = new PlayerDevelopmentService();

// 10,000 players over the league's spread of ages and ratings, each with the ceiling the roster
// shows.
function sample() {
  const random = createRandomGenerator(2026);
  return Array.from({ length: 10_000 }, () => {
    const age = random.nextInt(21, 38);
    const rating = random.nextInt(45, 92);
    const position = random.pick(POSITIONS);
    const ceiling = potential.calculatePotential({
      position,
      overallRating: rating,
      age,
      experience: Math.max(0, age - 22),
    } as Player).potentialCeiling;
    return { age, rating, ceiling, gamesPlayed: random.nextInt(0, 17) };
  });
}

function changes(group: (age: number) => boolean) {
  const random = createRandomGenerator(7);
  return sample()
    .filter((p) => group(p.age))
    .map((p) => ({ ...p, after: ratingChange(p, random) }));
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

describe('ratingChange over a league', () => {
  it('lets players 25 and under improve on average', () => {
    expect(mean(changes((age) => age <= 25).map((p) => p.after - p.rating))).toBeGreaterThan(0.5);
  });

  it('keeps the prime years about level', () => {
    expect(
      Math.abs(mean(changes((age) => age >= 26 && age <= 29).map((p) => p.after - p.rating)))
    ).toBeLessThan(1.5);
  });

  it('makes players 30 and over decline on average, though some still have a good year', () => {
    const veterans = changes((age) => age >= 30);
    expect(mean(veterans.map((p) => p.after - p.rating))).toBeLessThan(-0.5);
    expect(veterans.filter((p) => p.after > p.rating).length / veterans.length).toBeGreaterThan(
      0.03
    );
  });

  it('never grows past the ceiling nor leaves 1-99', () => {
    for (const p of changes(() => true)) {
      expect(p.after).toBeGreaterThanOrEqual(1);
      expect(p.after).toBeLessThanOrEqual(99);
      if (p.after > p.rating) expect(p.after).toBeLessThanOrEqual(Math.max(p.ceiling, p.rating));
    }
  });

  it('rewards playing time for young players', () => {
    const random = () => createRandomGenerator(11);
    const young = { age: 23, rating: 60, ceiling: 90 };
    const bench = Array.from({ length: 2000 }, () =>
      ratingChange({ ...young, gamesPlayed: 0 }, random())
    );
    const starter = Array.from({ length: 2000 }, () =>
      ratingChange({ ...young, gamesPlayed: 16 }, random())
    );
    expect(mean(starter)).toBeGreaterThan(mean(bench));
  });
});
