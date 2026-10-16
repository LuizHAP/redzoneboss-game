import { describe, expect, it } from 'vitest';

import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS, replayPause } from './replayLength';
import type { FieldHighlight } from './types';

const highlight: FieldHighlight = {
  kind: 'interception',
  label: 'INTERCEPTION',
  quarter: 3,
  offenseIsHome: true,
  teamIsHome: false,
};
const routine: FieldHighlight = {
  kind: 'routine',
  label: '',
  quarter: 3,
  offenseIsHome: true,
  teamIsHome: true,
  routine: { badge: [{ team: 'home' }, ' +6 YARDS'], team: 'home' },
};

// At the fast speed the next play was snapped half a second after a touchdown, so a highlight
// could not be seen before the field moved on.
describe('replayPause', () => {
  it('holds the next snap while the field replays each highlight', () => {
    expect(replayPause('fast', [highlight, highlight])).toBe(2 * HIGHLIGHT_REPLAY_MS);
    expect(replayPause('detailed', [])).toBe(0);
  });

  it('holds a routine play for its short replay only', () => {
    expect(ROUTINE_REPLAY_MS).toBe(1200);
    expect(replayPause('fast', [highlight, routine, routine])).toBe(5200);
  });

  it('does not hold a game being simulated instantly', () => {
    expect(replayPause('instant', [highlight, routine])).toBe(0);
  });
});
