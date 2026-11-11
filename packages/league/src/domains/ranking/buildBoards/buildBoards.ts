import type { RankingBoard, RankingBoardKind, RankingRow } from '@endzone/shared/types/ranking';

import type { PointBucket, RankedUser } from './types';
import { BOARD_SIZE } from '../rankingThresholds/rankingThresholds';
import { nextWeekStart, weekStart } from '../weekStart/weekStart';

interface Score {
  userId: string;
  points: number;
  reachedAt: string;
}

// Points, then who reached them first, then the username: the order never changes between reads.
function ordered(scores: Score[], users: Map<string, RankedUser>): Score[] {
  return scores
    .filter((score) => score.points > 0 && users.has(score.userId))
    .sort(
      (a, b) =>
        b.points - a.points ||
        a.reachedAt.localeCompare(b.reachedAt) ||
        users.get(a.userId)!.username.localeCompare(users.get(b.userId)!.username)
    );
}

function sumBy(buckets: PointBucket[], key: (bucket: PointBucket) => string): Map<string, Score> {
  const sums = new Map<string, Score>();
  for (const bucket of buckets) {
    const id = key(bucket);
    const score = sums.get(id) ?? { userId: bucket.userId, points: 0, reachedAt: '' };
    score.points += bucket.points;
    if (bucket.lastAt > score.reachedAt) score.reachedAt = bucket.lastAt;
    sums.set(id, score);
  }
  return sums;
}

function weekScores(buckets: PointBucket[], start: Date): Score[] {
  const inWeek = buckets.filter((bucket) => bucket.weekStart === start.toISOString());
  return [...sumBy(inWeek, (bucket) => bucket.userId).values()];
}

function careerScores(buckets: PointBucket[]): Score[] {
  return [...sumBy(buckets, (bucket) => bucket.userId).values()];
}

function seasonScores(buckets: PointBucket[]): Score[] {
  const best = new Map<string, Score>();
  for (const score of sumBy(buckets, (bucket) => `${bucket.userId}:${bucket.seasonId}`).values()) {
    const current = best.get(score.userId);
    if (
      current === undefined ||
      score.points > current.points ||
      (score.points === current.points && score.reachedAt < current.reachedAt)
    ) {
      best.set(score.userId, score);
    }
  }
  return [...best.values()];
}

function rowsOf(
  now: Score[],
  before: Score[],
  users: Map<string, RankedUser>
): { rows: RankingRow[]; all: RankingRow[] } {
  const earlier = new Map(ordered(before, users).map((score, i) => [score.userId, i + 1]));
  const all = ordered(now, users).map((score, index): RankingRow => {
    const user = users.get(score.userId)!;
    const was = earlier.get(score.userId);
    return {
      position: index + 1,
      change: was === undefined ? 'new' : was - (index + 1),
      userId: score.userId,
      username: user.username,
      team: user.team,
      points: score.points,
    };
  });
  return { rows: all.slice(0, BOARD_SIZE), all };
}

export interface Boards {
  boards: Record<RankingBoardKind, RankingBoard>;
  /** Every ranked row of each board, to find a coach outside the first 100 */
  everyone: Record<RankingBoardKind, RankingRow[]>;
}

// The week board is compared with the week before; the season and career boards with how they stood
// when the current week began.
export function buildBoards(
  buckets: PointBucket[],
  users: Map<string, RankedUser>,
  now: Date
): Boards {
  const start = weekStart(now);
  const previous = new Date(start.getTime() - 7 * 24 * 60 * 60 * 1000);
  const older = buckets.filter((bucket) => bucket.weekStart < start.toISOString());

  const week = rowsOf(weekScores(buckets, start), weekScores(buckets, previous), users);
  const season = rowsOf(seasonScores(buckets), seasonScores(older), users);
  const career = rowsOf(careerScores(buckets), careerScores(older), users);
  return {
    boards: {
      week: {
        kind: 'week',
        rows: week.rows,
        startsAt: start.toISOString(),
        resetsAt: nextWeekStart(now).toISOString(),
      },
      season: { kind: 'season', rows: season.rows, startsAt: null, resetsAt: null },
      career: { kind: 'career', rows: career.rows, startsAt: null, resetsAt: null },
    },
    everyone: { week: week.all, season: season.all, career: career.all },
  };
}
