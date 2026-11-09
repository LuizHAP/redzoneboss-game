import { describe, expect, it } from 'vitest';

import { playoffPictureNews } from './playoffPicture';
import { weekInputForTest } from '../../weekNewsForTest';

describe('playoffPictureNews', () => {
  it('makes no news before the regular season ends', () => {
    expect(playoffPictureNews(weekInputForTest())).toEqual([]);
  });

  it('writes one item per division title and one per conference No. 1 seed', () => {
    const items = playoffPictureNews(
      weekInputForTest({
        playoffFacts: {
          divisionWinners: [
            { teamId: 'a', conference: 'AFC', division: 'East', wins: 13, losses: 4, ties: 0 },
            { teamId: 'c', conference: 'NFC', division: 'West', wins: 11, losses: 5, ties: 1 },
          ],
          topSeeds: [{ teamId: 'a', conference: 'AFC', wins: 13, losses: 4, ties: 0 }],
        },
      })
    );

    expect(items.map((i) => [i.title, i.importance])).toEqual([
      ['TA win the AFC East', 2],
      ['TC win the NFC West', 2],
      ["TA take the AFC's No. 1 seed", 3],
    ]);
    expect(items[1]!.body).toBe('C City TC finished 11-5-1 and took the division title.');
    expect(items.every((i) => i.type === 'playoffs' && i.gameId === null)).toBe(true);
  });
});
