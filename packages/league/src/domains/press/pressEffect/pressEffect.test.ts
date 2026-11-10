import { PRESS_KINDS, PRESS_TONES } from '@endzone/shared/types/press';
import { describe, expect, it } from 'vitest';

import { pressEffect, repeatsOf } from './pressEffect';
import { TONE_EFFECTS } from '../pressThresholds/pressThresholds';

const total = (effect: { owner: number; fans: number; lockerRoom: number }) =>
  effect.owner + effect.fans + effect.lockerRoom;
const size = (effect: { owner: number; fans: number; lockerRoom: number }) =>
  Math.abs(effect.owner) + Math.abs(effect.fans) + Math.abs(effect.lockerRoom);

describe('the effect table', () => {
  it('keeps a first answer between -6 and +6 on every trust', () => {
    for (const kind of PRESS_KINDS) {
      for (const tone of PRESS_TONES) {
        for (const value of Object.values(TONE_EFFECTS[kind][tone])) {
          expect(value).toBeGreaterThanOrEqual(-6);
          expect(value).toBeLessThanOrEqual(6);
        }
      }
    }
  });

  it('gives every tone the largest total in at least one kind, so none is always best', () => {
    const best = new Set(
      PRESS_KINDS.map(
        (kind) =>
          [...PRESS_TONES].sort(
            (a, b) => total(TONE_EFFECTS[kind][b]) - total(TONE_EFFECTS[kind][a])
          )[0]
      )
    );

    expect([...best].sort()).toEqual([...PRESS_TONES].sort());
  });
});

describe('pressEffect', () => {
  it('gives the full effect to a tone not used lately', () => {
    const result = pressEffect('after_win', 'humble', ['confident', 'demanding', 'evasive']);

    expect(result.repeats).toBe(0);
    expect(result.factor).toBe(1);
    expect(result.effect).toEqual(TONE_EFFECTS.after_win.humble);
  });

  it('shrinks the effect with each repeat of the tone among the latest three', () => {
    const sizes = [0, 1, 2, 3].map((n) =>
      size(pressEffect('win_streak', 'confident', Array(n).fill('confident')).effect)
    );

    expect(sizes[1]!).toBeLessThan(sizes[0]!);
    expect(sizes[2]!).toBeLessThan(sizes[1]!);
    expect(sizes[3]!).toBeLessThanOrEqual(sizes[2]!);
    expect(sizes[3]!).toBeLessThanOrEqual(sizes[0]! / 2);
  });

  it('cuts to 60%, 30% and 20% of the full effect', () => {
    const factors = [1, 2, 3].map(
      (n) => pressEffect('first_game', 'confident', Array(n).fill('confident')).factor
    );

    expect(factors).toEqual([0.6, 0.3, 0.2]);
  });

  it('leaves another tone at its full effect while the first one is repeated', () => {
    const result = pressEffect('win_streak', 'humble', ['confident', 'confident', 'confident']);

    expect(result.effect).toEqual(TONE_EFFECTS.win_streak.humble);
  });

  it('only looks at the latest three answers', () => {
    expect(repeatsOf('confident', ['humble', 'humble', 'evasive', 'confident', 'confident'])).toBe(
      0
    );
    expect(repeatsOf('confident', ['confident', 'humble', 'confident', 'confident'])).toBe(2);
  });

  it('never turns a zero into a movement nor a movement into the opposite sign', () => {
    for (const kind of PRESS_KINDS) {
      for (const tone of PRESS_TONES) {
        for (const repeats of [0, 1, 2, 3]) {
          const full = TONE_EFFECTS[kind][tone];
          const { effect } = pressEffect(kind, tone, Array(repeats).fill(tone));
          for (const key of ['owner', 'fans', 'lockerRoom'] as const) {
            if (full[key] === 0) expect(effect[key]).toBe(0);
            expect(Math.sign(effect[key]) * Math.sign(full[key])).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });
});
