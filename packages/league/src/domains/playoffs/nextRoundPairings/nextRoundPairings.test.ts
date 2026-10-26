import { describe, expect, it } from 'vitest';

import { nextRoundPairings } from './nextRoundPairings';
import type { SeededTeam } from '../types';

const team = (conference: 'AFC' | 'NFC', seed: number, winPercentage = 0.6): SeededTeam => ({
  teamId: `${conference}-${seed}`,
  conference,
  seed,
  stadiumId: `stadium-${conference}-${seed}`,
  winPercentage,
});

const matchups = (pairings: ReturnType<typeof nextRoundPairings>) =>
  pairings.map((p) => `${p.awayTeamId}@${p.homeTeamId}`).sort();

describe('nextRoundPairings', () => {
  it('pairs the 1 seed with the lowest seed left in the Divisional round', () => {
    const survivors = [1, 2, 3, 5]
      .map((s) => team('AFC', s))
      .concat([1, 4, 6, 7].map((s) => team('NFC', s)));

    expect(matchups(nextRoundPairings('divisional', survivors))).toEqual(
      ['AFC-5@AFC-1', 'AFC-3@AFC-2', 'NFC-7@NFC-1', 'NFC-6@NFC-4'].sort()
    );
  });

  it('pairs the two survivors of a conference at the higher seed', () => {
    const survivors = [team('AFC', 6), team('AFC', 2), team('NFC', 1), team('NFC', 5)];

    expect(matchups(nextRoundPairings('conference', survivors))).toEqual(
      ['AFC-6@AFC-2', 'NFC-5@NFC-1'].sort()
    );
  });

  it('puts the Super Bowl at the better seed, then at the better record', () => {
    expect(matchups(nextRoundPairings('super_bowl', [team('AFC', 3), team('NFC', 1)]))).toEqual([
      'AFC-3@NFC-1',
    ]);
    expect(
      matchups(nextRoundPairings('super_bowl', [team('AFC', 1, 0.8), team('NFC', 1, 0.75)]))
    ).toEqual(['NFC-1@AFC-1']);
  });

  it('plays every pairing at the home team stadium', () => {
    const pairings = nextRoundPairings('conference', [team('AFC', 4), team('AFC', 7)]);

    expect(pairings).toEqual([
      { homeTeamId: 'AFC-4', awayTeamId: 'AFC-7', stadiumId: 'stadium-AFC-4' },
    ]);
  });
});
