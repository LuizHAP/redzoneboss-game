import { describe, expect, it } from 'vitest';

import { tradeNews, type TradeNewsInput } from './tradeNews';
import { factForTest, teamsForTest } from '../../../../testing/marketNewsForTest';

function input(overrides: Partial<TradeNewsInput> = {}): TradeNewsInput {
  return {
    seasonId: 's1',
    week: 3,
    tradeId: 't1',
    coachTeamId: 'kc',
    otherTeamId: 'gb',
    coach: {
      teamId: 'kc',
      received: [factForTest({ playerId: 'p1', name: 'Marcus Hill', overall: 84 })],
    },
    other: {
      teamId: 'gb',
      received: [factForTest({ playerId: 'p2', name: 'Dan Lowe', position: 'QB', overall: 84 })],
    },
    teams: teamsForTest(['kc', 'gb']),
    ...overrides,
  };
}

describe('the news of a trade', () => {
  it('names the best player each side receives, in the headline and in the player ids', () => {
    const news = tradeNews(input())!;

    expect(news.title).toBe(
      'Chiefs and Packers swap stars: Kansas City gets Marcus Hill, Green Bay gets Dan Lowe'
    );
    expect(news.playerIds).toEqual(['p1', 'p2']);
    expect(news.teamIds).toEqual(['kc', 'gb']);
    expect(news.type).toBe('market');
    expect(news.gameId).toBeNull();
    expect(news.dedupeKey).toBe('s1:3:market:trade:t1');
  });

  it('weighs a quarterback of 80 above a receiver of 83, and breaks a tie by player id', () => {
    const news = tradeNews(
      input({
        coach: {
          teamId: 'kc',
          received: [
            factForTest({ playerId: 'b', name: 'Bee', overall: 83 }),
            factForTest({ playerId: 'q', name: 'Que', position: 'QB', overall: 80 }),
            factForTest({ playerId: 'a', name: 'Ay', position: 'QB', overall: 80 }),
          ],
        },
      })
    )!;

    expect(news.playerIds.slice(0, 2)).toEqual(['a', 'p2']);
    expect(news.title).toContain('Kansas City gets Ay');
  });

  it('lists every player by side in the body and puts the rest after the two named', () => {
    const news = tradeNews(
      input({
        coach: {
          teamId: 'kc',
          received: [
            factForTest({ playerId: 'p1', name: 'Marcus Hill', overall: 84 }),
            factForTest({ playerId: 'p3', name: 'Tom Roe', position: 'CB', overall: 79 }),
          ],
        },
      })
    )!;

    expect(news.body).toBe(
      'Kansas City Chiefs receive Marcus Hill (WR, 84) and Tom Roe (CB, 79). Green Bay Packers receive Dan Lowe (QB, 84).'
    );
    expect(news.playerIds).toEqual(['p1', 'p2', 'p3']);
  });

  it('takes the importance from the highest rating moved', () => {
    expect(tradeNews(input())!.importance).toBe(2);
    expect(
      tradeNews(
        input({
          other: {
            teamId: 'gb',
            received: [factForTest({ playerId: 'p2', name: 'Dan Lowe', overall: 70 })],
          },
          coach: {
            teamId: 'kc',
            received: [factForTest({ playerId: 'p1', name: 'Marcus Hill', overall: 60 })],
          },
        })
      )!.importance
    ).toBe(1);
  });

  it('writes nothing when a team name is missing', () => {
    expect(tradeNews(input({ teams: teamsForTest(['kc']) }))).toBeNull();
  });
});
