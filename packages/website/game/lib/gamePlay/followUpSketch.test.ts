import { describe, expect, it } from 'vitest';

import { followUpReplayOf } from './fieldHighlights';
import { openingReplayOf } from './openingReplay';
import { routineReplayOfFollowUp } from './routineHighlight';
import type { LiveFollowUpPlay } from './types';

const sketch = {
  formation: 'kickoff' as const,
  alignment: 'kickoff_return' as const,
  players: [],
  ball: [],
  air: [0.24, 0.56] as [number, number],
  hotId: null,
  named: [],
  endT: 0.95,
};

const kickoff = (over: Partial<LiveFollowUpPlay> = {}): LiveFollowUpPlay => ({
  playType: 'kickoff',
  result: 'kickoff',
  description: 'kicks it 62 yards',
  team: 'home',
  points: 0,
  highlight: null,
  path: { segments: [{ kind: 'kick', from: 35, to: 97, team: 'offense' }] },
  ...over,
});

describe('a follow-up with its players', () => {
  it('carries the sketch, the type and the follow-up mark on a routine highlight', () => {
    expect(routineReplayOfFollowUp(kickoff({ sketch }), 1, undefined)).toMatchObject({
      sketch,
      playType: 'kickoff',
      followUp: true,
    });
  });

  it('carries them on a highlight in full too', () => {
    const touchdown = kickoff({
      result: 'return_touchdown',
      points: 6,
      scoringTeam: 'away',
      highlight: { kind: 'return_touchdown', label: 'KICKOFF RETURN TOUCHDOWN' },
      sketch,
    });
    expect(followUpReplayOf(touchdown, 1, undefined)).toMatchObject({
      sketch,
      playType: 'kickoff',
      followUp: true,
    });
  });

  it("carries the extra point's type", () => {
    const aTry = kickoff({
      playType: 'extra_point',
      result: 'extra_point_good',
      points: 1,
      sketch,
    });
    expect(routineReplayOfFollowUp(aTry, 1, undefined)).toMatchObject({ playType: 'extra_point' });
  });

  it('adds none of the three to a follow-up with no sketch', () => {
    for (const replay of [
      routineReplayOfFollowUp(kickoff(), 1, undefined),
      routineReplayOfFollowUp(kickoff({ sketch: null }), 1, undefined),
    ]) {
      expect(replay).not.toHaveProperty('sketch');
      expect(replay).not.toHaveProperty('playType');
      expect(replay).not.toHaveProperty('followUp');
    }
  });

  it('gives the opening kickoff the opening sketch', () => {
    const [replay] = openingReplayOf({
      kickDistance: 62,
      returnYards: 27,
      isTouchback: false,
      isReturnTouchdown: false,
      startingYardLine: 27,
      kickingTeam: 'away',
      receivingTeam: 'home',
      description: 'kicks it',
      path: { segments: [{ kind: 'kick', from: 35, to: 97, team: 'offense' }] },
      sketch,
    });
    expect(replay).toMatchObject({ sketch, followUp: true });
  });
});
