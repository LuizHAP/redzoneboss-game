import { describe, expect, it } from 'vitest';

import { kickoffPathOf, playPathOf, type PlayPathInput } from './playPath';

const snap = (input: Partial<PlayPathInput>): PlayPathInput => ({
  playType: 'pass',
  result: 'complete',
  yardLine: 30,
  yardsGained: 0,
  isScoring: false,
  ...input,
});

// The replay drew every play as one straight line from the snap to where the ball stopped.
describe('playPathOf', () => {
  it('flies a completed pass to the catch, then runs it after the catch', () => {
    expect(playPathOf(snap({ yardsGained: 15, outcome: { airYards: 8 } }))).toEqual({
      segments: [
        { kind: 'air', from: 30, to: 38, team: 'offense' },
        { kind: 'ground', from: 38, to: 45, team: 'offense' },
      ],
    });
  });

  it('flies a pass caught where it ended with no run after it', () => {
    expect(
      playPathOf(snap({ yardsGained: 70, result: 'touchdown', outcome: { airYards: 70 } }))
    ).toEqual({ segments: [{ kind: 'air', from: 30, to: 100, team: 'offense' }] });
  });

  it('flies an incomplete pass to its target, uncaught', () => {
    expect(playPathOf(snap({ result: 'incomplete', outcome: { airYards: 16 } }))).toEqual({
      segments: [{ kind: 'air', from: 30, to: 46, team: 'offense', caught: false }],
    });
  });

  it('flies an interception to the defender, who runs it back to the line or to a score', () => {
    expect(playPathOf(snap({ result: 'interception', outcome: { airYards: 16 } }))).toEqual({
      segments: [
        { kind: 'air', from: 30, to: 46, team: 'offense' },
        { kind: 'ground', from: 46, to: 30, team: 'defense' },
      ],
    });
    expect(
      playPathOf(snap({ result: 'interception', isScoring: true, outcome: { airYards: 16 } }))
        ?.segments[1]
    ).toEqual({ kind: 'ground', from: 46, to: -5, team: 'defense' });
  });

  it('runs a run on the ground, to its side', () => {
    expect(
      playPathOf(
        snap({ playType: 'run', result: 'rush', yardsGained: 6, outcome: { runSide: 'left' } })
      )
    ).toEqual({ segments: [{ kind: 'ground', from: 30, to: 36, team: 'offense', side: 'left' }] });
  });

  it('runs a sack backward on the ground', () => {
    expect(playPathOf(snap({ result: 'sack', yardsGained: -7 }))).toEqual({
      segments: [{ kind: 'ground', from: 30, to: 23, team: 'offense' }],
    });
  });

  it('kicks a punt high and runs its return back', () => {
    expect(
      playPathOf(snap({ playType: 'punt', result: 'punt', kickYards: 45, returnYards: 8 }))
    ).toEqual({
      segments: [
        { kind: 'kick', from: 30, to: 75, team: 'offense' },
        { kind: 'ground', from: 75, to: 67, team: 'defense' },
      ],
    });
  });

  it('kicks a touchback into the end zone with no return, and no farther than the end line', () => {
    expect(
      playPathOf(
        snap({ playType: 'punt', result: 'punt', yardLine: 60, kickYards: 55, returnYards: 0 })
      )
    ).toEqual({ segments: [{ kind: 'kick', from: 60, to: 110, team: 'offense' }] });
  });

  it('kicks a field goal from the hold to the goalposts', () => {
    expect(
      playPathOf(snap({ playType: 'field_goal', result: 'field_goal', yardLine: 75 }))
    ).toEqual({ segments: [{ kind: 'kick', from: 68, to: 110, team: 'offense' }] });
  });

  it('sends a missed field goal outside the upright it missed', () => {
    expect(
      playPathOf(
        snap({
          playType: 'field_goal',
          result: 'missed',
          yardLine: 70,
          outcome: { missSide: 'left' },
        })
      )
    ).toEqual({ segments: [{ kind: 'kick', from: 63, to: 110, team: 'offense', side: 'left' }] });
  });

  it('draws nothing for a kneel, a spike or a run stopped at the line', () => {
    expect(playPathOf(snap({ playType: 'kneel', result: 'kneel', yardsGained: -1 }))).toBeNull();
    expect(playPathOf(snap({ playType: 'spike', result: 'spike' }))).toBeNull();
    expect(playPathOf(snap({ playType: 'run', result: 'rush', yardsGained: 0 }))).toBeNull();
  });
});

describe('kickoffPathOf', () => {
  it("kicks from the kicking team's 35 and runs the return back", () => {
    expect(kickoffPathOf(62, 24, false)).toEqual({
      segments: [
        { kind: 'kick', from: 35, to: 97, team: 'offense' },
        { kind: 'ground', from: 97, to: 73, team: 'defense' },
      ],
    });
    expect(kickoffPathOf(70, 0, true).segments).toHaveLength(1);
  });
});
