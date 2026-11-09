import { describe, expect, it } from 'vitest';

import { closeFinishNews } from './closeFinish';
import { gameForTest, weekInputForTest } from '../../weekNewsForTest';

describe('closeFinishNews', () => {
  it('reports a one-point game with importance 1', () => {
    const [item] = closeFinishNews(
      weekInputForTest({ games: [gameForTest({ id: 'g1', homeScore: 21, awayScore: 20 })] })
    );

    expect(item).toMatchObject({ type: 'result', importance: 1, title: 'TA edge TB 21-20' });
  });

  it('ignores a two-point game and a tie', () => {
    expect(
      closeFinishNews(
        weekInputForTest({
          games: [
            gameForTest({ id: 'g1', homeScore: 22, awayScore: 20 }),
            gameForTest({ id: 'g2', homeScore: 20, awayScore: 20 }),
          ],
        })
      )
    ).toEqual([]);
  });
});
