import { describe, expect, it } from 'vitest';

import { chooseProspect, type BoardEntry } from './chooseProspect';

const entry = (id: string, position: string, mid: number, rank: number): BoardEntry => ({
  id,
  position,
  rangeLow: mid - 4,
  rangeHigh: mid + 4,
  potential: 'B',
  rank,
});

describe('chooseProspect', () => {
  const board = [entry('a', 'WR', 70, 1), entry('b', 'CB', 66, 2), entry('c', 'WR', 66, 3)];

  it('takes the best value when the team has no need', () => {
    expect(chooseProspect(board, new Map())?.id).toBe('a');
  });

  it('lets a position need beat a small value gap', () => {
    expect(chooseProspect(board, new Map([['CB', 20]]))?.id).toBe('b');
  });

  it('is the same prospect for the same state', () => {
    const needs = new Map([['CB', 6]]);
    expect(chooseProspect(board, needs)?.id).toBe(chooseProspect([...board].reverse(), needs)?.id);
  });

  it('breaks a score tie by the better rank, then the lower id', () => {
    const tied = [entry('z', 'WR', 66, 5), entry('y', 'WR', 66, 4)];
    expect(chooseProspect(tied, new Map())?.id).toBe('y');
    const sameRank = [entry('z', 'WR', 66, 4), entry('y', 'WR', 66, 4)];
    expect(chooseProspect(sameRank, new Map())?.id).toBe('y');
  });

  it('falls back to any position and returns null on an empty board', () => {
    expect(chooseProspect([entry('k', 'K', 60, 1)], new Map([['QB', 50]]))?.id).toBe('k');
    expect(chooseProspect([], new Map())).toBeNull();
  });
});
