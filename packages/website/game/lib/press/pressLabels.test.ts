import { PRESS_KINDS, PRESS_TONES } from '@endzone/shared/types/press';
import { describe, expect, it } from 'vitest';

import { KIND_LABELS, TONE_LABELS, weekLabel } from './pressLabels';

describe('the press conference labels', () => {
  it('words every kind and every tone', () => {
    expect(PRESS_KINDS.map((kind) => KIND_LABELS[kind])).toEqual([
      'Before the first game',
      'After a win',
      'After a loss',
      'After a blowout win',
      'After a blowout loss',
      'On a winning streak',
      'On a losing streak',
    ]);
    expect(PRESS_TONES.map((tone) => TONE_LABELS[tone])).toEqual([
      'Confident',
      'Humble',
      'Demanding',
      'Evasive',
    ]);
  });

  it('names the week a question follows, or the first game before week 1', () => {
    expect(weekLabel(8)).toBe('After Week 8');
    expect(weekLabel(0)).toBe('Before Week 1');
  });
});
