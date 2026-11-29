import { describe, expect, it } from 'vitest';

import { dismissalReason } from './dismissalRule';
import { blackMondayVerdict } from '../blackMondayRule/blackMondayRule';

const base = { closesRegularSeason: false, owner: 50, goal: 'playoffs' as const };

describe('dismissalReason', () => {
  it('dismisses after three games under the line, from week 7', () => {
    expect(dismissalReason({ ...base, week: 7, recentScores: [40, 15, 18, 12] })).toBe(
      'losing_streak'
    );
  });

  it('never dismisses by the streak in the first six weeks', () => {
    expect(dismissalReason({ ...base, week: 6, recentScores: [10, 10, 10] })).toBeNull();
    expect(dismissalReason({ ...base, week: 3, recentScores: [5, 5, 5] })).toBeNull();
  });

  it('needs three games in a row, not two', () => {
    expect(dismissalReason({ ...base, week: 9, recentScores: [15, 15] })).toBeNull();
    expect(dismissalReason({ ...base, week: 9, recentScores: [15, 30, 15] })).toBeNull();
  });

  it('dismisses on Black Monday for a low job score', () => {
    expect(
      dismissalReason({ ...base, week: 17, closesRegularSeason: true, recentScores: [60, 29] })
    ).toBe('black_monday');
  });

  it('dismisses on Black Monday for a low owner when the goal was the playoffs or better', () => {
    const input = {
      ...base,
      week: 17,
      closesRegularSeason: true,
      recentScores: [50, 50],
      owner: 19,
    };

    expect(dismissalReason(input)).toBe('black_monday');
    expect(dismissalReason({ ...input, goal: 'contend' })).toBe('black_monday');
    expect(dismissalReason({ ...input, goal: 'above_500' })).toBeNull();
    expect(dismissalReason({ ...input, goal: 'rebuild' })).toBeNull();
  });

  it('keeps a coach whose score is at the Black Monday line', () => {
    expect(
      dismissalReason({ ...base, week: 17, closesRegularSeason: true, recentScores: [30, 30] })
    ).toBeNull();
  });

  it('does not run Black Monday before the regular season ends', () => {
    expect(dismissalReason({ ...base, week: 12, recentScores: [25, 28] })).toBeNull();
  });

  it('is black_monday on the closing week exactly when the shared rule has a verdict', () => {
    for (const score of [0, 29, 30, 31, 80]) {
      for (const owner of [0, 19, 20, 21, 90]) {
        for (const goal of ['contend', 'playoffs', 'above_500', 'rebuild'] as const) {
          const reason = dismissalReason({
            week: 17,
            closesRegularSeason: true,
            recentScores: [60, score],
            owner,
            goal,
          });

          expect(reason === 'black_monday').toBe(
            blackMondayVerdict({ score, owner, goal }) !== null
          );
        }
      }
    }
  });
});
