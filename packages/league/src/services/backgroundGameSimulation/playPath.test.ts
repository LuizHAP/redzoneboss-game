import type { KickoffResult } from '@endzone/engine/kickoff/kickoff';
import { describe, expect, it } from 'vitest';

import {
  extraPointPathOf,
  kickoffPathOf,
  playPathOf,
  twoPointPathOf,
  type PlayPathInput,
} from './playPath';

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
        { kind: 'air', from: 24, to: 38, team: 'offense' },
        { kind: 'ground', from: 38, to: 45, team: 'offense' },
      ],
    });
  });

  it('flies a pass caught where it ended with no run after it', () => {
    expect(
      playPathOf(snap({ yardsGained: 70, result: 'touchdown', outcome: { airYards: 70 } }))
    ).toEqual({ segments: [{ kind: 'air', from: 24, to: 100, team: 'offense' }] });
  });

  it('flies an incomplete pass to its target, uncaught', () => {
    expect(playPathOf(snap({ result: 'incomplete', outcome: { airYards: 16 } }))).toEqual({
      segments: [{ kind: 'air', from: 24, to: 46, team: 'offense', caught: false }],
    });
  });

  it('flies an interception to the defender, who runs it back to the line or to a score', () => {
    expect(playPathOf(snap({ result: 'interception', outcome: { airYards: 16 } }))).toEqual({
      segments: [
        { kind: 'air', from: 24, to: 46, team: 'offense' },
        { kind: 'ground', from: 46, to: 30, team: 'defense' },
      ],
    });
    expect(
      playPathOf(snap({ result: 'interception', isScoring: true, outcome: { airYards: 16 } }))
        ?.segments[1]
    ).toEqual({ kind: 'ground', from: 46, to: -5, team: 'defense' });
  });

  it('throws a pass toward the side the engine chose, caught, dropped or picked', () => {
    const air = (input: Partial<PlayPathInput>) =>
      playPathOf(snap({ outcome: { airYards: 16, passSide: 'left' }, ...input }))?.segments[0];
    expect(air({})).toMatchObject({ kind: 'air', side: 'left' });
    expect(air({ result: 'incomplete' })).toMatchObject({ caught: false, side: 'left' });
    expect(
      air({ result: 'interception', outcome: { airYards: 16, passSide: 'right' } })
    ).toMatchObject({
      side: 'right',
    });
    expect(playPathOf(snap({ outcome: { airYards: 16 } }))?.segments[0]).not.toHaveProperty('side');
  });

  it('runs an interception back the yards the engine drew', () => {
    const picked = snap({ result: 'interception', outcome: { airYards: 16, returnYards: 9 } });
    expect(playPathOf(picked)?.segments).toEqual([
      { kind: 'air', from: 24, to: 46, team: 'offense' },
      { kind: 'ground', from: 46, to: 37, team: 'defense' },
    ]);
    expect(
      playPathOf({ ...picked, outcome: { airYards: 16, returnYards: 0 } })?.segments
    ).toHaveLength(1);
    expect(
      playPathOf(snap({ result: 'interception', outcome: { airYards: 80 } }))?.segments
    ).toHaveLength(1);
  });

  it('runs a lost fumble back from its spot, to the end zone on a score', () => {
    const fumbled = snap({
      playType: 'run',
      result: 'fumble_lost',
      yardsGained: 6,
      outcome: { returnYards: 4 },
    });
    expect(playPathOf(fumbled)?.segments[1]).toEqual({
      kind: 'ground',
      from: 36,
      to: 32,
      team: 'defense',
    });
    expect(playPathOf({ ...fumbled, isScoring: true })?.segments[1]).toEqual({
      kind: 'ground',
      from: 36,
      to: -5,
      team: 'defense',
    });
  });

  it('stops a blocked field goal at the line of scrimmage, with no upright', () => {
    const kick = { playType: 'field_goal', result: 'missed', yardLine: 70 } as const;
    expect(playPathOf(snap({ ...kick, blocked: true }))).toEqual({
      segments: [{ kind: 'kick', from: 63, to: 70, team: 'offense', blocked: true }],
    });
    expect(playPathOf(snap({ ...kick, outcome: { missSide: 'left' } }))).toEqual({
      segments: [{ kind: 'kick', from: 63, to: 110, team: 'offense', side: 'left' }],
    });
  });

  it('runs a run on the ground, to its side', () => {
    expect(
      playPathOf(
        snap({ playType: 'run', result: 'rush', yardsGained: 6, outcome: { runSide: 'left' } })
      )
    ).toEqual({ segments: [{ kind: 'ground', from: 25, to: 36, team: 'offense', side: 'left' }] });
  });

  // The design starts a play where it begins, behind the line: the replay started every one on it
  it('starts a play where the design draws it: the drop, the handoff, the punter', () => {
    const start = (input: Partial<PlayPathInput>) => playPathOf(snap(input))?.segments[0]?.from;

    expect(start({ yardsGained: 4, outcome: { airYards: 4 } })).toBe(24);
    expect(start({ playType: 'screen', yardsGained: 6, outcome: { airYards: -2 } })).toBe(24);
    expect(
      start({ playType: 'play_action', result: 'incomplete', outcome: { airYards: 32 } })
    ).toBe(24);
    expect(start({ playType: 'run', result: 'rush', yardsGained: -2 })).toBe(25);
    expect(start({ playType: 'draw', result: 'rush', yardsGained: 3 })).toBe(25);
    expect(start({ playType: 'qb_sneak', result: 'rush', yardsGained: 1 })).toBe(30);
    expect(start({ playType: 'punt', result: 'punt', kickYards: 45, returnYards: 0 })).toBe(17);
  });

  it('starts a sack at the drop, never past half the loss, so it always runs backward', () => {
    const sack = (loss: number) =>
      playPathOf(snap({ result: 'sack', yardsGained: -loss }))?.segments[0];

    expect(sack(12)).toMatchObject({ from: 26, to: 18 });
    expect(sack(3)).toMatchObject({ from: 29, to: 27 });
    expect(sack(1)).toMatchObject({ from: 30, to: 29 });
  });

  it('runs a sack backward on the ground', () => {
    expect(playPathOf(snap({ result: 'sack', yardsGained: -9 }))).toEqual({
      segments: [{ kind: 'ground', from: 26, to: 21, team: 'offense' }],
    });
  });

  it('kicks a punt high and runs its return back', () => {
    expect(
      playPathOf(snap({ playType: 'punt', result: 'punt', kickYards: 45, returnYards: 8 }))
    ).toEqual({
      segments: [
        { kind: 'kick', from: 17, to: 75, team: 'offense' },
        { kind: 'ground', from: 75, to: 67, team: 'defense' },
      ],
    });
  });

  it('kicks a touchback into the end zone with no return, and no farther than the end line', () => {
    expect(
      playPathOf(
        snap({ playType: 'punt', result: 'punt', yardLine: 60, kickYards: 55, returnYards: 0 })
      )
    ).toEqual({ segments: [{ kind: 'kick', from: 47, to: 110, team: 'offense' }] });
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

const kickoff = (overrides: Partial<KickoffResult>): KickoffResult => ({
  kickDistance: 62,
  returnYards: 24,
  isTouchback: false,
  isReturnTouchdown: false,
  startingYardLine: 24,
  timeElapsed: 6,
  ...overrides,
});

describe('kickoffPathOf', () => {
  it("kicks from the kicking team's 35 and runs the return back", () => {
    expect(kickoffPathOf(kickoff({}))).toEqual({
      segments: [
        { kind: 'kick', from: 35, to: 97, team: 'offense' },
        { kind: 'ground', from: 97, to: 76, team: 'defense' },
      ],
    });
    expect(kickoffPathOf(kickoff({ isTouchback: true, returnYards: 0 })).segments).toHaveLength(1);
  });

  // The engine's return yards are the line the receiving team starts on, so running them back from
  // where the kick came down ended the return yards away from the next snap.
  it('ends a return where the receiving team starts', () => {
    const path = kickoffPathOf(
      kickoff({ kickDistance: 68, returnYards: 30, startingYardLine: 30 })
    );

    expect(path.segments.at(-1)).toEqual({ kind: 'ground', from: 103, to: 70, team: 'defense' });
  });

  it("runs a return touchdown into the kicking team's end zone", () => {
    const path = kickoffPathOf(
      kickoff({ kickDistance: 65, returnYards: 100, isReturnTouchdown: true, startingYardLine: 55 })
    );

    expect(path.segments.at(-1)).toMatchObject({ from: 100, to: 0 });
  });
});

// Extra points and two-point tries went out with no path, so the field never drew them.
describe('extraPointPathOf', () => {
  it('kicks an extra point from the hold behind the 15 to the goalposts', () => {
    expect(extraPointPathOf()).toEqual({
      segments: [{ kind: 'kick', from: 78, to: 110, team: 'offense' }],
    });
  });

  it('sends a missed extra point outside the upright it missed', () => {
    expect(extraPointPathOf({ missSide: 'right' })).toEqual({
      segments: [{ kind: 'kick', from: 78, to: 110, team: 'offense', side: 'right' }],
    });
  });

  it('stops a blocked extra point at the line of scrimmage, with no side and nothing after it', () => {
    expect(extraPointPathOf({ blocked: true })).toEqual({
      segments: [{ kind: 'kick', from: 78, to: 85, team: 'offense', blocked: true }],
    });
  });
});

describe('twoPointPathOf', () => {
  it('carries a good try from the 2 across the goal line', () => {
    expect(twoPointPathOf(true)).toEqual({
      segments: [{ kind: 'ground', from: 98, to: 100, team: 'offense' }],
    });
  });

  it('draws nothing for a failed try, whose stop the engine does not decide', () => {
    expect(twoPointPathOf(false)).toBeNull();
  });
});
