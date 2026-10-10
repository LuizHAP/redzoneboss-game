import { describe, expect, it } from 'vitest';

import { HIGHLIGHT_REPLAY_MS, replayPause } from './fieldHighlights';
import type { FieldHighlight } from './types';

const highlight: FieldHighlight = {
  kind: 'interception',
  label: 'INTERCEPTION',
  quarter: 3,
  offenseIsHome: true,
  teamIsHome: false,
};

// At the fast speed the next play was snapped half a second after a touchdown, so a highlight
// could not be seen before the field moved on.
describe('replayPause', () => {
  it('holds the next snap while the field replays each highlight', () => {
    expect(replayPause('fast', [highlight, highlight])).toBe(2 * HIGHLIGHT_REPLAY_MS);
    expect(replayPause('detailed', [])).toBe(0);
  });

  it('does not hold a game being simulated instantly', () => {
    expect(replayPause('instant', [highlight])).toBe(0);
  });
});
