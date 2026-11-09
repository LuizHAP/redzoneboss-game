import { describe, expect, it } from 'vitest';

import { recordNews } from './record';
import { noBests } from '../../seasonBests/seasonBests';
import { gameForTest, lineForTest, weekInputForTest } from '../../weekNewsForTest';

const run = (
  bests: Partial<ReturnType<typeof noBests>>,
  ...lines: Parameters<typeof lineForTest>[0][]
) =>
  recordNews(
    weekInputForTest({
      games: [gameForTest({ id: 'g1' })],
      lines: lines.map(lineForTest),
      bests: { ...noBests(), ...bests },
    })
  );

describe('recordNews', () => {
  it('reports a line over the season best with importance 3', () => {
    const [item] = run({ passingYards: 410 }, { passingYards: 431 });

    expect(item).toMatchObject({
      type: 'record',
      importance: 3,
      title: 'Pat Passer sets the season best with 431 passing yards',
    });
  });

  it('needs more than the best so far', () => {
    expect(run({ passingYards: 431 }, { passingYards: 431 })).toEqual([]);
  });

  it('uses the performance threshold as the floor', () => {
    expect(run({}, { passingYards: 399 })).toEqual([]);
    expect(run({}, { passingYards: 400 })).toHaveLength(1);
  });

  it('keeps only the best line of the week for a stat', () => {
    const items = run(
      {},
      { passingYards: 420 },
      { playerId: 'p2', teamId: 'b', passingYards: 450 }
    );

    expect(items.map((i) => i.playerIds)).toEqual([['p2']]);
  });
});
