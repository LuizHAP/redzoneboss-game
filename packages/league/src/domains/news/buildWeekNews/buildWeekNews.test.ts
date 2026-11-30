import { describe, expect, it } from 'vitest';

import { buildWeekNews } from './buildWeekNews';
import { noBests } from '../seasonBests/seasonBests';
import type { NewsGame, WeekInjury } from '../types';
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

describe('buildWeekNews and injuries', () => {
  const hurt = (n: number, overrides: Partial<WeekInjury> = {}): WeekInjury => ({
    id: `i${n}`,
    gameId: 'g1',
    playerId: 'p1',
    teamId: 'a',
    position: 'WR',
    name: 'knee',
    weeksOut: 6,
    returnWeek: 12,
    starter: true,
    ...overrides,
  });

  it('keeps only the four most important injury stories, quarterbacks and season-ending first', () => {
    const injuries = [
      ...[1, 2, 3, 4].map((n) => hurt(n)),
      hurt(5, { position: 'QB' }),
      hurt(6, { weeksOut: null, returnWeek: null }),
    ];

    const items = buildWeekNews(weekInputForTest({ injuries }));

    expect(items).toHaveLength(4);
    expect(items.slice(0, 2).map((item) => item.dedupeKey)).toEqual([
      's1:5:injury:i5',
      's1:5:injury:i6',
    ]);
  });

  it('keeps every hurt starter of your team outside the cap of four', () => {
    const injuries = [
      ...[1, 2, 3, 4, 5].map((n) => hurt(n, { position: 'QB' })),
      hurt(6, { teamId: 'b', weeksOut: 1, returnWeek: 7 }),
      hurt(7, { teamId: 'b', weeksOut: 2, returnWeek: 8 }),
    ];

    const items = buildWeekNews(weekInputForTest({ injuries, yourTeamId: 'b' }));

    expect(items.map((item) => item.dedupeKey)).toEqual(
      expect.arrayContaining(['s1:5:injury:i6', 's1:5:injury:i7'])
    );
    expect(items.filter((item) => item.teamIds.includes('a'))).toHaveLength(4);
  });

  it('sorts an injury story after a result of the same importance and keeps the cut at 12', () => {
    const games = Array.from({ length: 14 }, (_, n) =>
      gameForTest({ id: `g${n}`, homeTeamId: 'a', awayTeamId: 'b', homeScore: 42, awayScore: 7 })
    );

    const items = buildWeekNews(weekInputForTest({ games, injuries: [hurt(1)] }));

    expect(items).toHaveLength(12);
    expect(items.every((item) => item.type !== 'injury')).toBe(true);
    const tied = buildWeekNews(
      weekInputForTest({
        games: [gameForTest({ id: 'g1', homeScore: 37, awayScore: 7 })],
        injuries: [hurt(1, { position: 'QB' })],
      })
    );
    expect(tied.map((item) => item.importance)).toEqual([2, 2]);
    expect(tied.map((item) => item.type)).toEqual(['result', 'injury']);
  });
});
