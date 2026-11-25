import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { extraPointPlayOf } from './extraPointPlay';

const outcome = (result: PlayOutcome['result'], extra: Partial<PlayOutcome> = {}): PlayOutcome => ({
  playType: 'extra_point',
  result,
  yardsGained: 0,
  isFirstDown: false,
  isTurnover: false,
  isScoring: result === 'extra_point_good',
  description: '',
  timeElapsed: 4,
  ...extra,
});

describe('extraPointPlayOf', () => {
  it.each([
    [
      'good',
      outcome('extra_point_good'),
      null,
      'extra_point_good',
      1,
      'Bates extra point is GOOD!',
    ],
    [
      'no good',
      outcome('extra_point_miss', { missSide: 'left' }),
      null,
      'extra_point_missed',
      0,
      'Bates extra point is NO GOOD!',
    ],
    [
      'blocked',
      outcome('extra_point_blocked'),
      null,
      'extra_point_blocked',
      0,
      'Bates extra point is BLOCKED',
    ],
    ['good, no rosters', null, { good: true }, 'extra_point_good', 1, 'Bates extra point is GOOD!'],
    [
      'no good, no rosters',
      null,
      { good: false, missSide: 'right' as const },
      'extra_point_missed',
      0,
      'Bates extra point is NO GOOD!',
    ],
    [
      'blocked, no rosters',
      null,
      { good: false, blocked: true },
      'extra_point_blocked',
      0,
      'Bates extra point is BLOCKED',
    ],
  ])('reads a %s try', (_name, fromEngine, fallback, result, points, description) => {
    expect(extraPointPlayOf(fromEngine, fallback, 'Bates')).toMatchObject({
      result,
      points,
      description,
    });
  });

  it('gives a blocked try no miss side and a missed one its side', () => {
    expect(
      extraPointPlayOf(outcome('extra_point_blocked'), null, 'Bates').missSide
    ).toBeUndefined();
    expect(
      extraPointPlayOf(outcome('extra_point_miss', { missSide: 'left' }), null, 'Bates').missSide
    ).toBe('left');
  });
});
