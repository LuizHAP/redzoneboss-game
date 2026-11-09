import { describe, expect, it } from 'vitest';

import { blowoutNews } from './blowout';
import { gameForTest, weekInputForTest } from '../../weekNewsForTest';

describe('blowoutNews', () => {
  it('reports a 28-point win with importance 2 and the real score', () => {
    const [item] = blowoutNews(
      weekInputForTest({ games: [gameForTest({ id: 'g1', homeScore: 38, awayScore: 10 })] })
    );

    expect(item).toMatchObject({
      type: 'result',
      importance: 2,
      title: 'TA crush TB 38-10',
      teamIds: ['a', 'b'],
      gameId: 'g1',
    });
    expect(item!.body).toContain('28 points');
    expect(item!.body).not.toContain('widest');
  });

  it('ignores a 27-point margin', () => {
    expect(
      blowoutNews(
        weekInputForTest({ games: [gameForTest({ id: 'g1', homeScore: 37, awayScore: 10 })] })
      )
    ).toEqual([]);
  });

  it('makes the widest margin of 35 or more a top story, and only that one', () => {
    const items = blowoutNews(
      weekInputForTest({
        games: [
          gameForTest({ id: 'g1', homeScore: 45, awayScore: 10 }),
          gameForTest({ id: 'g2', homeTeamId: 'c', awayTeamId: 'd', homeScore: 40, awayScore: 10 }),
        ],
      })
    );

    expect(items.map((i) => [i.gameId, i.importance])).toEqual([
      ['g1', 3],
      ['g2', 2],
    ]);
    expect(items[0]!.body).toContain('widest margin of the week');
  });

  it('keeps a 34-point widest margin at importance 2', () => {
    const [item] = blowoutNews(
      weekInputForTest({ games: [gameForTest({ id: 'g1', homeScore: 44, awayScore: 10 })] })
    );
    expect(item!.importance).toBe(2);
  });
});
