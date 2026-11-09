import { describe, expect, it } from 'vitest';

import { upsetNews } from './upset';
import { gameForTest, recordsForTest, weekInputForTest } from '../../weekNewsForTest';

// Home team a wins in every case below.
const upset = (records: Record<string, [number, number, number?]>) =>
  upsetNews(
    weekInputForTest({
      games: [gameForTest({ id: 'g1', homeScore: 20, awayScore: 17 })],
      records: recordsForTest(records),
    })
  );

describe('upsetNews', () => {
  it('reports a win over a team with a win rate 0.35 higher, with the records before the week', () => {
    const [item] = upset({ a: [3, 7], b: [7, 3] });

    expect(item).toMatchObject({ importance: 2, title: 'TA stun TB 20-17' });
    expect(item!.body).toBe('A City TA (3-7 before the week) beat B City TB (7-3).');
  });

  it('is a top story at a 0.5 gap', () => {
    expect(upset({ a: [2, 8], b: [8, 2] })[0]!.importance).toBe(3);
  });

  it('ignores a gap just under 0.35', () => {
    expect(upset({ a: [4, 6], b: [7, 3] })).toEqual([]);
  });

  it('needs 4 games for each team', () => {
    expect(upset({ a: [0, 3], b: [3, 0] })).toEqual([]);
  });

  it('ignores the better team winning', () => {
    const items = upsetNews(
      weekInputForTest({
        games: [gameForTest({ id: 'g1', homeScore: 20, awayScore: 17 })],
        records: recordsForTest({ a: [8, 2], b: [2, 8] }),
      })
    );
    expect(items).toEqual([]);
  });
});
