import type { RankingBoard } from '@endzone/shared/types/ranking';
import { describe, expect, it } from 'vitest';

import { rankingNote } from './rankingNote';

const board = (kind: RankingBoard['kind'], resetsAt: string | null = null): RankingBoard => ({
  kind,
  rows: [],
  startsAt: null,
  resetsAt,
});

describe('the note under the ranking tabs', () => {
  it('counts the days to the next Monday on the week board, rounding up', () => {
    const week = board('week', '2026-11-16T00:00:00.000Z');

    expect(rankingNote(week, new Date('2026-11-13T10:00:00.000Z'))).toBe(
      'This week, from Monday 00:00 UTC. It starts again in 3 days.'
    );
  });

  it('says 1 day on the last day of the week', () => {
    const week = board('week', '2026-11-16T00:00:00.000Z');

    expect(rankingNote(week, new Date('2026-11-15T23:00:00.000Z'))).toBe(
      'This week, from Monday 00:00 UTC. It starts again in 1 day.'
    );
  });

  it('explains the season and career boards', () => {
    const now = new Date('2026-11-13T10:00:00.000Z');

    expect(rankingNote(board('season'), now)).toBe("Each coach's best single season.");
    expect(rankingNote(board('career'), now)).toBe(
      'All games a coach has played, in every season.'
    );
  });
});
