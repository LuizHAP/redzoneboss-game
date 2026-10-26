import { describe, expect, it } from 'vitest';

import { wildCardPairings } from './wildCardPairings';
import type { SeededTeam } from '../types';

function seeds(conference: 'AFC' | 'NFC'): SeededTeam[] {
  return [3, 7, 1, 5, 2, 6, 4].map((seed) => ({
    teamId: `${conference}-${seed}`,
    conference,
    seed,
    stadiumId: `stadium-${conference}-${seed}`,
  }));
}

describe('wildCardPairings', () => {
  it('pairs 2v7, 3v6 and 4v5 in each conference at the higher seed, with seed 1 idle', () => {
    const pairings = wildCardPairings([...seeds('NFC'), ...seeds('AFC')]);

    expect(pairings).toEqual(
      ['AFC', 'NFC'].flatMap((conference) =>
        [
          [2, 7],
          [3, 6],
          [4, 5],
        ].map(([home, away]) => ({
          homeTeamId: `${conference}-${home}`,
          awayTeamId: `${conference}-${away}`,
          stadiumId: `stadium-${conference}-${home}`,
        }))
      )
    );
  });
});
