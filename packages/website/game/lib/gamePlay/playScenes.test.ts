import type { PathSegment } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import { replaySceneOf } from './replayScene';
import type { FieldHighlight } from './types';

const highlight = (
  segments: PathSegment[],
  extra: Partial<FieldHighlight> = {}
): FieldHighlight => ({
  kind: 'big_play',
  label: '+25 YARDS',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments },
  ...extra,
});

const segment = (
  kind: PathSegment['kind'],
  from: number,
  to: number,
  extra: Partial<PathSegment> = {}
): PathSegment => ({ kind, from, to, team: 'offense', ...extra });

describe('a pass', () => {
  it("dots the catch in the offense's color, then runs on after it", () => {
    const scene = replaySceneOf(highlight([segment('air', 30, 42), segment('ground', 42, 55)]));

    expect(scene.marks).toEqual([
      { kind: 'catch', at: { yard: 42, lane: 0.5 }, time: 650, team: 'home' },
    ]);
    expect(scene.dimBall).toBe(false);
  });

  it('crosses out where an incomplete pass fell, and dims the ball', () => {
    const scene = replaySceneOf(highlight([segment('air', 30, 46, { caught: false })]));

    expect(scene.marks).toEqual([
      { kind: 'x', at: { yard: 46, lane: 0.5 }, time: 650, team: null },
    ]);
    expect(scene.dimBall).toBe(true);
  });

  // The design's incomplete pass hops on twice past its target; the replay stopped dead on the X
  it('hops an incomplete pass on 4 yards past its target in 470 ms, the X left at the target', () => {
    const scene = replaySceneOf(highlight([segment('air', 30, 46, { caught: false })]));

    expect(scene.segments[1]).toMatchObject({
      kind: 'bounce',
      from: { yard: 46, lane: 0.5 },
      to: { yard: 50, lane: 0.5 },
      team: 'home',
      start: 650,
      end: 1120,
    });
    expect(scene.marks.map(({ kind }) => kind)).toEqual(['x']);
    expect(scene.stop).toBe(1120);
  });

  it('hops a pass thrown toward its own end zone the other way, and no farther than the end line', () => {
    expect(
      replaySceneOf(highlight([segment('air', 108, 108, { caught: false })])).segments[1]?.to.yard
    ).toBe(110);
    expect(
      replaySceneOf(highlight([segment('air', 98, 96, { caught: false })])).segments[1]?.to.yard
    ).toBe(92);
  });

  it('hops no caught pass', () => {
    const scene = replaySceneOf(highlight([segment('air', 30, 46)]));

    expect(scene.segments.map(({ kind }) => kind)).toEqual(['air']);
  });

  it("rings an interception in the defense's color, and returns it in that color", () => {
    const scene = replaySceneOf(
      highlight([segment('air', 45, 63), segment('ground', 63, 45, { team: 'defense' })], {
        kind: 'interception',
        label: 'INTERCEPTION',
        teamIsHome: false,
      })
    );
    // Its word squeezes the play: the return ends at 1054 ms, the word must be in by 1100
    const quicker = 1020 / 1054;

    expect(scene.marks).toEqual([
      { kind: 'swap', at: { yard: 63, lane: 0.5 }, time: 650 * quicker, team: 'away' },
    ]);
    expect(scene.segments.map(({ team }) => team)).toEqual(['home', 'away']);
  });
});

describe('a run', () => {
  const run = (side: 'left' | 'middle' | 'right') =>
    replaySceneOf(highlight([segment('ground', 30, 40, { side })])).segments[0]!;

  it("cuts to its side, from the offense's view, 5 px wide", () => {
    expect(run('left')).toMatchObject({
      from: { yard: 30, lane: 0.47 },
      to: { yard: 40, lane: 0.36 },
      width: 5,
    });
    expect(run('right').to).toEqual({ yard: 40, lane: 0.64 });
    expect(run('middle').to.lane).toBeCloseTo(0.525);
  });

  it('runs straight at the line, then bends into its cut', () => {
    const { bend } = run('right');

    expect(bend![0].yard).toBeCloseTo(36.7, 1);
    expect(bend![0].lane).toBeCloseTo(0.53);
    expect(bend![1].yard).toBeCloseTo(38.6, 1);
    expect(bend![1].lane).toBeCloseTo(0.555);
  });

  it('keeps a lost fumble ringed where the defense took the ball', () => {
    const scene = replaySceneOf(
      highlight([segment('ground', 30, 34, { side: 'middle' })], {
        kind: 'fumble',
        label: 'FUMBLE',
        teamIsHome: false,
      })
    );

    expect(scene.marks).toEqual([
      { kind: 'swap', at: scene.segments[0]!.to, time: scene.stop, team: 'away' },
    ]);
  });
});

describe('a sack', () => {
  const sack = replaySceneOf(
    highlight([segment('ground', 40, 33)], {
      kind: 'sack',
      label: 'SACK ON 3RD DOWN',
      isSack: true,
    })
  );

  it('drops back after a beat, from 300 ms, and stars the spot in the defense color', () => {
    expect(sack.segments[0]).toMatchObject({ start: 300, end: 550, width: 4 });
    expect(sack.marks).toEqual([
      { kind: 'star', at: { yard: 33, lane: 0.5 }, time: 550, team: 'away' },
    ]);
  });

  it("badges the sack in the defense's color", () => {
    expect(sack.badge?.team).toBe('away');
  });
});

describe('a punt or a kickoff', () => {
  it("flies high, dots the catch in the returner's color and runs the return back", () => {
    const scene = replaySceneOf(
      highlight([segment('kick', 35, 96), segment('ground', 96, 72, { team: 'defense' })])
    );

    expect(scene.segments.map(({ kind, team, start, end }) => [kind, team, start, end])).toEqual([
      ['kick', 'home', 200, 1150],
      ['ground', 'away', 1230, 1830],
    ]);
    expect(scene.marks).toEqual([
      { kind: 'catch', at: { yard: 96, lane: 0.5 }, time: 1150, team: 'away' },
    ]);
  });

  it('rests a touchback in the end zone inside a dashed ring', () => {
    const scene = replaySceneOf(highlight([segment('kick', 35, 105)]));

    expect(scene.marks).toEqual([
      { kind: 'rest', at: { yard: 105, lane: 0.5 }, time: 1150, team: null },
    ]);
  });
});
