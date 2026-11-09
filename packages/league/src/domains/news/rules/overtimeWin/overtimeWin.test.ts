import { describe, expect, it } from 'vitest';

import { overtimeWinNews } from './overtimeWin';
import { gameForTest, weekInputForTest } from '../../weekNewsForTest';

describe('overtimeWinNews', () => {
  it('reports a game that went past the fourth quarter', () => {
    const [item] = overtimeWinNews(
      weekInputForTest({
        games: [gameForTest({ id: 'g1', homeScore: 17, awayScore: 20, overtime: true })],
      })
    );

    expect(item).toMatchObject({
      type: 'result',
      importance: 2,
      title: 'TB beat TA 20-17 in overtime',
      gameId: 'g1',
    });
    expect(item!.body).toBe('The game went past regulation before B City TB won by 3.');
  });

  it('ignores a game decided in regulation and an overtime tie', () => {
    expect(
      overtimeWinNews(
        weekInputForTest({
          games: [
            gameForTest({ id: 'g1' }),
            gameForTest({ id: 'g2', homeScore: 20, awayScore: 20, overtime: true }),
          ],
        })
      )
    ).toEqual([]);
  });
});
