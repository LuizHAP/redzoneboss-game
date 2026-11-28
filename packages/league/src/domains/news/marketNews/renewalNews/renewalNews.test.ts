import { describe, expect, it } from 'vitest';

import { renewalNews, type RenewalNewsInput } from './renewalNews';
import { renewalForTest, teamsForTest } from '../../../../testing/marketNewsForTest';

function input(overrides: Partial<RenewalNewsInput> = {}): RenewalNewsInput {
  return {
    seasonId: 's2',
    moves: [],
    freed: new Set(),
    players: new Map(Array.from({ length: 20 }, (_, i) => [`p${i}`, `Player ${i}`])),
    teams: teamsForTest(['gb']),
    ...overrides,
  };
}

const ids = (moves: RenewalNewsInput['moves'], overrides: Partial<RenewalNewsInput> = {}) =>
  renewalNews(input({ moves, ...overrides })).map((n) => n.playerIds[0]);

describe('the news of a renewed starter', () => {
  it('is news at a rating of 88 and not at 87, and a quarterback of 84 is', () => {
    expect(
      ids([
        renewalForTest({ playerId: 'p1', ratingAfter: 88 }),
        renewalForTest({ playerId: 'p2', ratingAfter: 87 }),
        renewalForTest({ playerId: 'p3', position: 'QB', ratingAfter: 84 }),
      ])
    ).toEqual(['p1', 'p3']);
  });

  it('skips a bench player, a retiring player, a longer contract and a freed player', () => {
    expect(
      ids(
        [
          renewalForTest({ playerId: 'p1', isStarter: false }),
          renewalForTest({ playerId: 'p2', retires: true }),
          renewalForTest({ playerId: 'p3', contractYears: 2 }),
          renewalForTest({ playerId: 'p4' }),
        ],
        { freed: new Set(['p4']) }
      )
    ).toEqual([]);
  });

  it('keeps the 12 highest of more, ties by player id', () => {
    const moves = Array.from({ length: 14 }, (_, i) =>
      renewalForTest({ playerId: `p${i}`, ratingAfter: i === 13 ? 99 : 90 })
    );

    const got = ids(moves);

    expect(got).toHaveLength(12);
    expect(got[0]).toBe('p13');
    expect(got.slice(1)).toEqual([
      'p0',
      'p1',
      'p10',
      'p11',
      'p12',
      'p2',
      'p3',
      'p4',
      'p5',
      'p6',
      'p7',
    ]);
  });

  it('writes the row at week 0 of the new season with the renewed years', () => {
    const [news] = renewalNews(
      input({ moves: [renewalForTest({ playerId: 'p1', ratingAfter: 92, years: 1 })] })
    );

    expect(news).toEqual({
      type: 'market',
      importance: 3,
      title: 'Packers re-sign Player 1',
      body: 'WR, 92 OVR, renewed for 1 more year.',
      teamIds: ['gb'],
      playerIds: ['p1'],
      gameId: null,
      dedupeKey: 's2:0:market:renewal:p1',
    });
  });
});
