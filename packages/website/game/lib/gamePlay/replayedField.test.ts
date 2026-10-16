import { describe, expect, it } from 'vitest';

import { replayedField } from './replayedField';
import type { FieldHighlight } from './types';

// The next play: the home team's ball at its own 25, first down at the 35, in the third quarter
const next = { quarter: 3, lineOfScrimmage: 25, firstDownMarker: 35, isHomePossession: true };

const fieldGoal: FieldHighlight = {
  kind: 'field_goal',
  label: '47-YARD FIELD GOAL',
  quarter: 2,
  offenseIsHome: false,
  teamIsHome: false,
  snap: { lineOfScrimmage: 70, firstDownMarker: null },
};

describe('replayedField', () => {
  it("draws the replayed play's lines, its side and its offense while it replays", () => {
    expect(replayedField(next, { highlight: fieldGoal, replayKey: '0-0', resting: false })).toEqual(
      { quarter: 2, lineOfScrimmage: 70, firstDownMarker: null, isHomePossession: false }
    );
  });

  // The quarter's end drew the next drive's lines on the side the teams were leaving
  it("draws the next play's field under a highlight with no snap, the quarter's end", () => {
    const halftime: FieldHighlight = { ...fieldGoal, kind: 'end_of_quarter', label: 'HALFTIME' };
    delete halftime.snap;

    expect(replayedField(next, { highlight: halftime, replayKey: '0-1', resting: false })).toBe(
      next
    );
  });

  it("draws the next play's field once the replay rests, or with nothing to replay", () => {
    expect(replayedField(next, { highlight: fieldGoal, replayKey: '0-0', resting: true })).toBe(
      next
    );
    expect(replayedField(next, { highlight: null, replayKey: '0-0', resting: false })).toBe(next);
  });
});
