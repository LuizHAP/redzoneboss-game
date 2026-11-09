import { describe, expect, it } from 'vitest';

import { buildWeekNews } from './buildWeekNews';
import { noBests } from '../seasonBests/seasonBests';
import type { NewsGame } from '../types';
import {
  gameForTest,
  lineForTest,
  recordsForTest,
  teamsForTest,
  weekInputForTest,
} from '../weekNewsForTest';

describe('buildWeekNews', () => {
  it('makes no news of a week with nothing standing out', () => {
    expect(
      buildWeekNews(
        weekInputForTest({
          games: [
            gameForTest({ id: 'g1', homeScore: 24, awayScore: 17 }),
            gameForTest({
              id: 'g2',
              homeTeamId: 'c',
              awayTeamId: 'd',
              homeScore: 13,
              awayScore: 20,
            }),
          ],
          lines: [lineForTest({ passingYards: 280 })],
        })
      )
    ).toEqual([]);
  });

  it('makes one item for a game that is a blowout and an upset, with the higher importance', () => {
    const items = buildWeekNews(
      weekInputForTest({
        games: [gameForTest({ id: 'g1', homeScore: 42, awayScore: 7 })],
        records: recordsForTest({ a: [3, 7], b: [7, 3] }),
      })
    );

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ importance: 3, dedupeKey: 's1:5:result:g1' });
  });

  it('prefers the record over the performance of the same line', () => {
    const items = buildWeekNews(
      weekInputForTest({
        games: [gameForTest({ id: 'g1' })],
        lines: [lineForTest({ passingYards: 410 })],
        bests: noBests(),
      })
    );

    expect(items.map((i) => [i.type, i.dedupeKey])).toEqual([
      ['record', 's1:5:record:g1:p1:passingYards:410'],
    ]);
  });

  it('caps a week at 12 items, keeping the most important', () => {
    const games: NewsGame[] = Array.from({ length: 14 }, (_, i) =>
      gameForTest({
        id: `g${i}`,
        homeTeamId: `h${i}`,
        awayTeamId: `v${i}`,
        homeScore: i === 0 ? 21 : 38,
        awayScore: i === 0 ? 20 : 10,
      })
    );
    const ids = games.flatMap((g) => [g.homeTeamId, g.awayTeamId]);
    games.push(
      gameForTest({ id: 'top', homeTeamId: 'h0', awayTeamId: 'v0', homeScore: 50, awayScore: 3 })
    );

    const items = buildWeekNews(
      weekInputForTest({ games, teams: teamsForTest(ids), records: new Map() })
    );

    expect(items).toHaveLength(12);
    expect(items[0]!.dedupeKey).toBe('s1:5:result:top');
    expect(items.some((i) => i.dedupeKey === 's1:5:result:g0')).toBe(false);
  });

  it('is the same when built twice', () => {
    const input = weekInputForTest({
      games: [gameForTest({ id: 'g1', homeScore: 38, awayScore: 7 })],
    });
    expect(buildWeekNews(input)).toEqual(buildWeekNews(input));
  });
});
