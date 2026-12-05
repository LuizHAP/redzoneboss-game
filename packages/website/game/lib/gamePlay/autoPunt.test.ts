import { describe, expect, it } from 'vitest';

import { shouldAutoPunt } from './autoPunt';

const levels = [undefined, 'conservative', 'balanced', 'aggressive'] as const;

describe('shouldAutoPunt', () => {
  it.each(
    levels.flatMap((level) =>
      [2, 3].flatMap((distance) => [50, 51].map((yardsToGo) => ({ level, distance, yardsToGo })))
    )
  )('level $level, $distance to go, $yardsToGo yards out', ({ level, distance, yardsToGo }) => {
    const today = yardsToGo > 50 && distance > 2;

    expect(shouldAutoPunt(yardsToGo, distance, level)).toBe(level === 'aggressive' ? false : today);
  });
});
