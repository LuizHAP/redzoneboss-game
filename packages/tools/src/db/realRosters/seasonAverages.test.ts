import { describe, expect, it } from 'vitest';

import { blendSeasons, nameKey, percentiles, snapShares, statsById } from './seasonAverages';

describe('snapShares', () => {
  it('averages each share over the games a player took part in, by PFR id and by name', () => {
    const shares = snapShares([
      {
        pfr_player_id: 'MahoPa00',
        player: 'Patrick Mahomes',
        team: 'KC',
        offense_pct: '1',
        defense_pct: '0',
        st_pct: '0',
      },
      {
        pfr_player_id: 'MahoPa00',
        player: 'Patrick Mahomes',
        team: 'KC',
        offense_pct: '0.9',
        defense_pct: '0',
        st_pct: '0.1',
      },
    ]);

    expect(shares.get('MahoPa00')).toEqual({ offense: 0.95, defense: 0, specialTeams: 0.05 });
    expect(shares.get(nameKey('Patrick Mahomes', 'KC'))).toEqual(shares.get('MahoPa00'));
  });
});

describe('statsById', () => {
  it('keeps season rows of players who played', () => {
    const stats = statsById([
      { player_id: 'a', games: '17' },
      { player_id: 'b', games: '0' },
    ]);

    expect([...stats.keys()]).toEqual(['a']);
  });
});

describe('blendSeasons', () => {
  it('weighs this season 0.6 and last season 0.4, or takes the one there is', () => {
    expect(blendSeasons(1, 0.5)).toBeCloseTo(0.8);
    expect(blendSeasons(undefined, 0.5)).toBe(0.5);
    expect(blendSeasons(undefined, undefined)).toBeUndefined();
  });
});

describe('percentiles', () => {
  it('ranks values from 0 to 1, sharing the rank of ties', () => {
    const ranks = percentiles(
      new Map([
        ['a', 10],
        ['b', 30],
        ['c', 30],
        ['d', 50],
        ['e', 0],
      ])
    );

    expect(Object.fromEntries(ranks)).toEqual({ e: 0, a: 0.25, b: 0.625, c: 0.625, d: 1 });
  });
});
