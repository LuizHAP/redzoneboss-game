import { describe, expect, it } from 'vitest';

import { pressKind } from './pressKind';

const game = (pointsFor: number, pointsAgainst: number, streakAfter: number) => ({
  pointsFor,
  pointsAgainst,
  streakAfter,
});

describe('pressKind', () => {
  it.each([
    [24, 17, 1, 'after_win'],
    [17, 24, -1, 'after_loss'],
    [20, 20, 0, 'after_loss'],
    [35, 14, 1, 'blowout_win'],
    [34, 14, 1, 'after_win'],
    [10, 31, -1, 'blowout_loss'],
    [10, 30, -1, 'after_loss'],
  ])('reads %i-%i with a streak of %i as %s', (pf, pa, streak, kind) => {
    expect(pressKind(game(pf, pa, streak))).toBe(kind);
  });

  it('turns a run of three into a streak question, whatever the margin', () => {
    expect(pressKind(game(45, 3, 3))).toBe('win_streak');
    expect(pressKind(game(14, 17, -3))).toBe('loss_streak');
    expect(pressKind(game(24, 17, 2))).toBe('after_win');
  });
});
