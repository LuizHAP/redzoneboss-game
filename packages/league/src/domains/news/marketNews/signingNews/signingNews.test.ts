import { describe, expect, it } from 'vitest';

import { signingNews, type SigningNewsInput } from './signingNews';
import { moveForTest, teamsForTest } from '../../../../testing/marketNewsForTest';

function input(overrides: Partial<SigningNewsInput> = {}): SigningNewsInput {
  return {
    seasonId: 's1',
    week: 3,
    moves: [],
    activeBefore: new Map(),
    players: new Map(
      Array.from({ length: 12 }, (_, i) => [`p${i}`, `Player ${i}`] as [string, string])
    ),
    teams: teamsForTest(['gb', 'kc']),
    ...overrides,
  };
}

describe('the news of a free agent signing', () => {
  it('is news at a market rating of 84 and not at 83', () => {
    const news = signingNews(
      input({
        moves: [
          moveForTest({ playerId: 'p1', overall: 84 }),
          moveForTest({ playerId: 'p2', overall: 83 }),
        ],
      })
    );

    expect(news.map((n) => n.playerIds)).toEqual([['p1']]);
  });

  it('counts a quarterback of 80 as 84', () => {
    const news = signingNews(
      input({ moves: [moveForTest({ playerId: 'p1', position: 'QB', overall: 80 })] })
    );

    expect(news).toHaveLength(1);
    expect(news[0]!.importance).toBe(1);
  });

  it('skips a practice squad signing', () => {
    expect(
      signingNews(input({ moves: [moveForTest({ playerId: 'p1', squad: 'practice_squad' })] }))
    ).toEqual([]);
  });

  it('skips a signing that does not beat the starters at his position', () => {
    const news = signingNews(
      input({
        moves: [moveForTest({ playerId: 'p1', position: 'QB', overall: 85 })],
        activeBefore: new Map([['gb', { QB: [95] }]]),
      })
    );

    expect(news).toEqual([]);
  });

  it('replays the moves of a team in order, the second one must beat the first', () => {
    const news = signingNews(
      input({
        moves: [
          moveForTest({ playerId: 'p1', position: 'QB', overall: 90 }),
          moveForTest({ playerId: 'p2', position: 'QB', overall: 88 }),
        ],
        activeBefore: new Map([['gb', { QB: [70] }]]),
      })
    );

    expect(news.map((n) => n.playerIds[0])).toEqual(['p1']);
  });

  it('keeps the 6 highest of more, ties by player id', () => {
    const moves = Array.from({ length: 8 }, (_, i) =>
      moveForTest({
        playerId: `p${i}`,
        teamId: i % 2 === 0 ? 'gb' : 'kc',
        position: ['WR', 'CB', 'LB', 'TE'][Math.floor(i / 2)]!,
        overall: i === 7 ? 99 : 85,
      })
    );

    const news = signingNews(input({ moves }));

    expect(news.map((n) => n.playerIds[0])).toEqual(['p7', 'p0', 'p1', 'p2', 'p3', 'p4']);
  });

  it('drops an item with no player name', () => {
    const news = signingNews(input({ moves: [moveForTest({ playerId: 'ghost' })] }));

    expect(news).toEqual([]);
  });

  it('writes the row of a signing', () => {
    const [news] = signingNews(
      input({
        moves: [
          moveForTest({ playerId: 'p1', teamId: 'gb', position: 'WR', overall: 92, years: 1 }),
        ],
      })
    );

    expect(news).toEqual({
      type: 'market',
      importance: 3,
      title: 'Packers sign free agent Player 1',
      body: 'WR, 92 OVR, signed for 1 year.',
      teamIds: ['gb'],
      playerIds: ['p1'],
      gameId: null,
      dedupeKey: 's1:3:market:signing:p1:gb',
    });
  });
});
