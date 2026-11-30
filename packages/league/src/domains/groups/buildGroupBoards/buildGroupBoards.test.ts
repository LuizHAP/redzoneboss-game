import { RANKING_BOARDS } from '@endzone/shared/types/ranking';
import { describe, expect, it } from 'vitest';

import { buildGroupBoards } from './buildGroupBoards';
import { buildBoards } from '../../ranking/buildBoards/buildBoards';
import type { PointBucket, RankedUser } from '../../ranking/buildBoards/types';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-09T00:00:00.000Z';
const LAST_WEEK = '2026-11-02T00:00:00.000Z';

const members = ['ann', 'bob', 'cat', 'dan', 'eve', 'zed'];
const users = new Map<string, RankedUser>(members.map((id) => [id, { username: id, team: null }]));

const bucket = (
  userId: string,
  points: number,
  weekStart = THIS_WEEK,
  seasonId = 's1'
): PointBucket => ({ userId, seasonId, weekStart, points, lastAt: '2026-11-10T10:00:00Z' });

const buckets = [
  bucket('ann', 20),
  bucket('bob', 30),
  bucket('cat', 30, LAST_WEEK),
  bucket('ann', 10, LAST_WEEK),
  bucket('dan', 20, THIS_WEEK, 's2'),
];

function build(viewerId = 'ann', ownerId = 'ann', input = buckets) {
  return buildGroupBoards({ buckets: input, users, ownerId, viewerId }, NOW);
}

const shown = (
  rows: { position: number; change: number | 'new'; points: number; username: string }[]
) => rows.map(({ position, change, points, username }) => ({ position, change, points, username }));

describe('buildGroupBoards', () => {
  it('ranks the members like the public boards do for the same points', () => {
    const { everyone } = buildBoards(buckets, users, NOW);
    const group = build();

    for (const kind of RANKING_BOARDS) {
      expect(shown(group[kind].rows.slice(0, everyone[kind].length))).toEqual(
        shown(everyone[kind])
      );
    }
  });

  it('lists every member on each board', () => {
    const group = build();

    for (const kind of RANKING_BOARDS) {
      expect(group[kind].rows.map((row) => row.username).sort()).toEqual(members);
    }
  });

  it('appends a member with no points, in username order, with 0 and positions continuing', () => {
    const { week } = build();

    expect(shown(week.rows).slice(3)).toEqual([
      { position: 4, change: 0, points: 0, username: 'cat' },
      { position: 5, change: 0, points: 0, username: 'eve' },
      { position: 6, change: 0, points: 0, username: 'zed' },
    ]);
  });

  it('ranks a member with points only in an earlier week on season and career, not on week', () => {
    const group = build();

    expect(group.week.rows.find((row) => row.username === 'cat')).toMatchObject({ points: 0 });
    for (const kind of ['season', 'career'] as const) {
      expect(group[kind].rows.find((row) => row.username === 'cat')).toMatchObject({
        points: 30,
        position: 3,
      });
    }
  });

  it('keeps the tie-break of the public boards for equal points', () => {
    const tied = [bucket('bob', 10), bucket('ann', 10)];

    expect(
      build('ann', 'ann', tied)
        .week.rows.slice(0, 2)
        .map((row) => row.username)
    ).toEqual(['ann', 'bob']);
  });

  it("marks only the viewer's row as theirs and only the owner's row as the owner's", () => {
    const { career } = build('bob', 'ann');

    expect(career.rows.filter((row) => row.isMe).map((row) => row.username)).toEqual(['bob']);
    expect(career.rows.filter((row) => row.isOwner).map((row) => row.username)).toEqual(['ann']);
  });

  it("fills memberId only for the owner's view and only on other members' rows", () => {
    const asOwner = build('ann', 'ann').week.rows;
    const asMember = build('bob', 'ann').week.rows;

    expect(asOwner.find((row) => row.username === 'ann')!.memberId).toBeNull();
    expect(asOwner.filter((row) => row.username !== 'ann').map((row) => row.memberId)).toEqual(
      asOwner.filter((row) => row.username !== 'ann').map((row) => row.username)
    );
    expect(asMember.every((row) => row.memberId === null)).toBe(true);
  });

  it('carries no account id on a row', () => {
    for (const kind of RANKING_BOARDS) {
      for (const row of build()[kind].rows) expect(row).not.toHaveProperty('userId');
    }
  });

  it("gives the week board's window and none to the others", () => {
    const { boards } = buildBoards(buckets, users, NOW);
    const group = build();

    expect(group.week.startsAt).toBe(boards.week.startsAt);
    expect(group.week.resetsAt).toBe(boards.week.resetsAt);
    expect([group.season.startsAt, group.career.resetsAt]).toEqual([null, null]);
  });
});
