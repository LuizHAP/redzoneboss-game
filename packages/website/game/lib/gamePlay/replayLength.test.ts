import { describe, expect, it } from 'vitest';

import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS, replayMsOf, replayPause } from './replayLength';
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
    expect(replayPause('fast', [highlight, routine, routine])).toBe(4400);
  });

  it('holds a highlight 2 s, and a decisive kick 2.8 s for its longer flight', () => {
    const decisive: FieldHighlight = {
      ...highlight,
      kind: 'field_goal',
      label: '48-YARD FIELD GOAL',
      decisive: {},
    };

    expect(replayPause('fast', [highlight])).toBe(2000);
    expect(replayPause('fast', [decisive])).toBe(2800);
  });

  it('does not hold a game being simulated instantly', () => {
    expect(replayPause('instant', [highlight, routine])).toBe(0);
  });
});

describe('replayMsOf, a kick drawn with its players', () => {
  const players = {
    players: [],
    ball: [],
    air: null,
    hotId: null,
    named: [],
    endT: 0.95,
    alignment: 'punt_return' as const,
  };
  const kick: FieldHighlight = { ...highlight, sketch: { ...players, formation: 'punt' } };
  const run: FieldHighlight = {
    ...highlight,
    sketch: { ...players, formation: 'shotgun', alignment: 'nickel' },
  };

  it('holds the whole line-up at detailed and keeps today at fast and normal', () => {
    expect(replayMsOf(kick, 'detailed')).toBe(4200);
    expect(replayMsOf(kick, 'fast')).toBe(HIGHLIGHT_REPLAY_MS);
    expect(replayMsOf(kick, 'normal')).toBe(HIGHLIGHT_REPLAY_MS);
    expect(replayPause('detailed', [kick, kick])).toBe(8400);
  });

  it('leaves a run or a pass sketch at every speed as it was', () => {
    for (const speed of ['fast', 'normal', 'detailed'] as const) {
      expect(replayMsOf(run, speed)).toBe(HIGHLIGHT_REPLAY_MS);
    }
  });
});
