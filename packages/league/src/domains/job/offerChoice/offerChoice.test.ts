import { describe, expect, it } from 'vitest';

import { chooseOffers, offerCount } from './offerChoice';

const teams = Array.from({ length: 32 }, (_, i) => ({ teamId: `t${i + 1}`, strengthRank: i + 1 }));

describe('offerCount', () => {
  it.each([
    [0.65, 5],
    [0.5, 5],
    [0.4, 4],
    [0.35, 4],
    [0.2, 3],
    [0, 3],
  ])('gives a win rate of %d %i offers', (rate, count) => {
    expect(offerCount(rate)).toBe(count);
  });
});

describe('chooseOffers', () => {
  it.each([0.1, 0.4, 0.7])('returns 3 to 5 distinct teams, never the old one (rate %d)', (rate) => {
    const offers = chooseOffers('seed-a', 't9', teams, rate);

    expect(offers.length).toBeGreaterThanOrEqual(3);
    expect(offers.length).toBeLessThanOrEqual(5);
    expect(new Set(offers.map((o) => o.teamId)).size).toBe(offers.length);
    expect(offers.map((o) => o.teamId)).not.toContain('t9');
  });

  it('gives the same list for the same seed and a different one for another', () => {
    const first = chooseOffers('seed-a', 't9', teams, 0.7).map((o) => o.teamId);

    expect(chooseOffers('seed-a', 't9', teams, 0.7).map((o) => o.teamId)).toEqual(first);
    const others = ['seed-b', 'seed-c', 'seed-d'].map((s) =>
      chooseOffers(s, 't9', teams, 0.7)
        .map((o) => o.teamId)
        .join()
    );
    expect(others.some((list) => list !== first.join())).toBe(true);
  });

  it('spans strong and weak teams', () => {
    const ranks = chooseOffers('seed-a', 't9', teams, 0.7).map((o) => o.strengthRank);

    expect(Math.min(...ranks)).toBeLessThan(10);
    expect(Math.max(...ranks)).toBeGreaterThan(22);
  });

  it('lists the offers from the strongest team down', () => {
    const ranks = chooseOffers('seed-a', 't9', teams, 0.7).map((o) => o.strengthRank);

    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('offers what exists when fewer teams are left', () => {
    expect(chooseOffers('s', 't1', teams.slice(0, 3), 0.7)).toHaveLength(2);
  });
});
