import { describe, expect, it } from 'vitest';

import { performanceNews } from './performance';
import { gameForTest, lineForTest, weekInputForTest } from '../../weekNewsForTest';

const run = (line: Parameters<typeof lineForTest>[0]) =>
  performanceNews(
    weekInputForTest({ games: [gameForTest({ id: 'g1' })], lines: [lineForTest(line)] })
  );

describe('performanceNews', () => {
  it.each([
    [{ passingYards: 400 }, 'Pat Passer throws for 400 yards'],
    [{ rushingYards: 150 }, 'Pat Passer rushes for 150 yards'],
    [{ receivingYards: 170 }, 'Pat Passer catches for 170 yards'],
    [{ touchdowns: 4 }, 'Pat Passer scores 4 touchdowns'],
  ])('reports a line at the threshold %j', (line, title) => {
    const [item] = run(line);

    expect(item).toMatchObject({ type: 'performance', importance: 2, title, playerIds: ['p1'] });
    expect(item!.body).toBe('A City TA beat B City TB 24-20.');
  });

  it.each([
    [{ passingYards: 399 }],
    [{ rushingYards: 149 }],
    [{ receivingYards: 169 }],
    [{ touchdowns: 3 }],
  ])('ignores a line just under the threshold %j', (line) => {
    expect(run(line)).toEqual([]);
  });

  it('makes one item per player and game, headlined by the stat furthest over its bar', () => {
    const items = run({ passingYards: 420, touchdowns: 5 });

    expect(items).toHaveLength(1);
    expect(items[0]!.title).toBe('Pat Passer scores 5 touchdowns');
  });

  it('does not repeat the player or the stat in the body', () => {
    const [item] = run({ passingYards: 412 });

    expect(item!.body).not.toContain('Pat Passer');
    expect(item!.body).not.toContain('412');
  });

  it('words a loss as a loss', () => {
    const [item] = performanceNews(
      weekInputForTest({
        games: [gameForTest({ id: 'g1', homeScore: 10, awayScore: 31 })],
        lines: [lineForTest({ passingYards: 410 })],
      })
    );
    expect(item!.body).toBe('A City TA fell to B City TB 31-10.');
  });
});
