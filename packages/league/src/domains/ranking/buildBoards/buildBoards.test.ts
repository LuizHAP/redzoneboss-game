import { describe, expect, it } from 'vitest';

import { buildBoards } from './buildBoards';
import type { PointBucket, RankedUser } from './types';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-09T00:00:00.000Z';
const LAST_WEEK = '2026-11-02T00:00:00.000Z';

const users = new Map<string, RankedUser>(
  ['ann', 'bob', 'cat', 'dan'].map((name) => [name, { username: name, team: null }])
);

const bucket = (
  userId: string,
  points: number,
  weekStart = THIS_WEEK,
  seasonId = 's1',
  lastAt = '2026-11-10T10:00:00Z'
): PointBucket => ({ userId, seasonId, weekStart, points, lastAt });

const names = (rows: { username: string }[]) => rows.map((row) => row.username);

describe('the week board', () => {
  it('lists the coaches by points and counts only this week', () => {
    const { boards } = buildBoards(
      [bucket('ann', 20), bucket('bob', 30), bucket('cat', 99, LAST_WEEK)],
      users,
      NOW
    );

    expect(names(boards.week.rows)).toEqual(['bob', 'ann']);
    expect(boards.week.rows.map((row) => row.points)).toEqual([30, 20]);
    expect(boards.week.startsAt).toBe(THIS_WEEK);
    expect(boards.week.resetsAt).toBe('2026-11-16T00:00:00.000Z');
  });

  it('is empty on a Monday before anyone has played', () => {
    const monday = new Date('2026-11-16T00:00:30Z');

    expect(buildBoards([bucket('ann', 50)], users, monday).boards.week.rows).toEqual([]);
  });

  it('shows the places gained since last week, and new for a coach who was not on it', () => {
    const { boards } = buildBoards(
      [
        bucket('ann', 10, LAST_WEEK),
        bucket('bob', 20, LAST_WEEK),
        bucket('ann', 40),
        bucket('bob', 30),
        bucket('cat', 20),
      ],
      users,
      NOW
    );

    const byName = Object.fromEntries(boards.week.rows.map((row) => [row.username, row.change]));
    expect(byName).toEqual({ ann: 1, bob: -1, cat: 'new' });
  });

  it('shows 0 when the place did not change', () => {
    const { boards } = buildBoards([bucket('ann', 10, LAST_WEEK), bucket('ann', 40)], users, NOW);

    expect(boards.week.rows[0]?.change).toBe(0);
  });
});

describe('the season and career boards', () => {
  const seasons = [
    bucket('ann', 30, LAST_WEEK, 's1'),
    bucket('ann', 20, THIS_WEEK, 's1'),
    bucket('ann', 60, THIS_WEEK, 's2'),
    bucket('bob', 70, LAST_WEEK, 's1'),
  ];

  it('shows each coach by the best single season', () => {
    const { boards } = buildBoards(seasons, users, NOW);

    expect(boards.season.rows.map((row) => [row.username, row.points])).toEqual([
      ['bob', 70],
      ['ann', 60],
    ]);
  });

  it('shows each coach by the sum of every game', () => {
    const { boards } = buildBoards(seasons, users, NOW);

    expect(boards.career.rows.map((row) => [row.username, row.points])).toEqual([
      ['ann', 110],
      ['bob', 70],
    ]);
  });

  it('compares with the board as it stood when this week began', () => {
    const { boards } = buildBoards(seasons, users, NOW);

    const career = Object.fromEntries(boards.career.rows.map((row) => [row.username, row.change]));
    expect(career).toEqual({ ann: 1, bob: -1 });
  });
});

describe('every board', () => {
  it('breaks a tie by who reached the points first, then by username, the same on every read', () => {
    const tied = [
      bucket('cat', 10, THIS_WEEK, 's1', '2026-11-10T09:00:00Z'),
      bucket('bob', 10, THIS_WEEK, 's1', '2026-11-10T08:00:00Z'),
      bucket('ann', 10, THIS_WEEK, 's1', '2026-11-10T09:00:00Z'),
    ];

    const first = buildBoards(tied, users, NOW).boards.week.rows;
    const again = buildBoards([...tied].reverse(), users, NOW).boards.week.rows;

    expect(names(first)).toEqual(['bob', 'ann', 'cat']);
    expect(names(again)).toEqual(names(first));
    expect(first.map((row) => row.position)).toEqual([1, 2, 3]);
  });

  it('leaves out a coach who is not visible and keeps the others in order', () => {
    const { boards } = buildBoards(
      [bucket('ann', 50), bucket('ghost', 99), bucket('bob', 10)],
      users,
      NOW
    );

    expect(names(boards.week.rows)).toEqual(['ann', 'bob']);
  });

  it('keeps the first 100 and still knows everyone for a coach outside them', () => {
    const many = new Map<string, RankedUser>();
    const buckets: PointBucket[] = [];
    for (let i = 0; i < 130; i += 1) {
      many.set(`u${i}`, { username: `u${i}`, team: null });
      buckets.push(bucket(`u${i}`, 1000 - i));
    }

    const { boards, everyone } = buildBoards(buckets, many, NOW);

    expect(boards.week.rows).toHaveLength(100);
    expect(everyone.week).toHaveLength(130);
    expect(everyone.week[129]?.position).toBe(130);
  });
});
