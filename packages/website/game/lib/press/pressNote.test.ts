import { describe, expect, it } from 'vitest';

import { pressNote } from './pressNote';
import { pressTotalChange } from './pressTotalChange';

describe('the note under an answered question', () => {
  it('only points at the next question when the tone was not repeated', () => {
    expect(pressNote({ repeats: 0, factor: 1 })).toBe(
      'The next question comes after your next game.'
    );
  });

  it('says how much of the effect a repeated tone kept', () => {
    expect(pressNote({ repeats: 1, factor: 0.6 })).toBe(
      'You used this tone in your last answers, so its effect was cut to 60%. The next question comes after your next game.'
    );
  });
});

describe('the total change of an answer', () => {
  it('adds the three trust changes', () => {
    expect(pressTotalChange({ owner: 2, fans: -1, lockerRoom: -3 })).toBe(-2);
  });
});
