import { describe, expect, it } from 'vitest';

import { clientPlayCall } from './clientPlayCall';

const firstAndTen = { down: 1, yardLine: 30 };
const thirdAndLong = { down: 3, yardLine: 60 };
// A 47-yard field goal
const fourthInRange = { down: 4, yardLine: 70 };
// An 82-yard field goal
const fourthOutOfRange = { down: 4, yardLine: 35 };
// Exactly 58 yards, the longest the play callers try
const fourthAtTheLimit = { down: 4, yardLine: 59 };

describe('what the server runs from the play a client asks for', () => {
  it.each([
    ['field_goal', 'field_goal', firstAndTen],
    ['punt', 'punt', firstAndTen],
    ['field_goal', undefined, thirdAndLong],
    ['punt', undefined, thirdAndLong],
    ['auto', 'field_goal', firstAndTen],
    ['auto', 'punt', thirdAndLong],
  ] as const)('calls %s (decision %s) itself off 4th down', (playType, decision, situation) => {
    expect(clientPlayCall(playType, decision, situation)).toEqual({
      playType: 'auto',
      decision: undefined,
    });
  });

  it('runs a punt on 4th down', () => {
    expect(clientPlayCall('punt', 'punt', fourthOutOfRange)).toEqual({
      playType: 'punt',
      decision: 'punt',
    });
  });

  it('runs a field goal on 4th down from 58 yards or closer', () => {
    expect(clientPlayCall('field_goal', 'field_goal', fourthInRange)).toEqual({
      playType: 'field_goal',
      decision: 'field_goal',
    });
    expect(clientPlayCall('field_goal', 'field_goal', fourthAtTheLimit)).toEqual({
      playType: 'field_goal',
      decision: 'field_goal',
    });
  });

  it('calls a 4th down itself when the field goal asked for is longer than 58 yards', () => {
    expect(clientPlayCall('field_goal', 'field_goal', fourthOutOfRange)).toEqual({
      playType: 'auto',
      decision: undefined,
    });
    expect(clientPlayCall('auto', 'field_goal', fourthOutOfRange)).toEqual({
      playType: 'auto',
      decision: undefined,
    });
  });

  it('turns a 4th down decision into the play it names, as before', () => {
    expect(clientPlayCall('auto', 'punt', fourthInRange)).toEqual({
      playType: 'punt',
      decision: 'punt',
    });
    expect(clientPlayCall('auto', 'field_goal', fourthInRange)).toEqual({
      playType: 'field_goal',
      decision: 'field_goal',
    });
  });

  it('keeps going for it on 4th down for the server to call the conversion play', () => {
    expect(clientPlayCall('auto', 'go_for_it', fourthInRange)).toEqual({
      playType: 'auto',
      decision: 'go_for_it',
    });
  });

  it.each([
    ['auto', firstAndTen],
    ['run', thirdAndLong],
    ['pass', fourthInRange],
    ['kneel', firstAndTen],
  ] as const)('leaves %s with no decision as it is', (playType, situation) => {
    expect(clientPlayCall(playType, undefined, situation)).toEqual({
      playType,
      decision: undefined,
    });
  });
});
