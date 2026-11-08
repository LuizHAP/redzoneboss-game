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

const offense = (kind: PathSegment['kind'], from: number, to: number): PathSegment => ({
  kind,
  from,
  to,
  team: 'offense',
});

describe('replaySceneOf, timing', () => {
  it('throws a pass in 450 ms, holds 80 ms at the catch, then runs 18 ms a yard', () => {
    const scene = replaySceneOf(highlight([offense('air', 30, 42), offense('ground', 42, 55)]));

    expect(scene.segments.map(({ start, end }) => [start, end])).toEqual([
      [200, 650],
      [730, 964],
    ]);
    expect(scene.stop).toBe(964);
  });

  it('carries a run 25 ms a yard', () => {
    const scene = replaySceneOf(highlight([offense('ground', 30, 46)]));

    expect(scene.segments[0]).toMatchObject({ start: 200, end: 600 });
  });

  it('flies a kick for 950 ms', () => {
    const scene = replaySceneOf(highlight([offense('kick', 35, 100)]));

    expect(scene.segments[0]).toMatchObject({ start: 200, end: 1150 });
  });

  it('shows a highlight with no path as its badge alone, after the setup', () => {
    const scene = replaySceneOf({ ...highlight([]), path: undefined } as unknown as FieldHighlight);

    expect(scene.segments).toEqual([]);
    expect(scene.stop).toBe(200);
  });
});

describe('replaySceneOf, the drawing', () => {
  it('arcs passes and kicks 3 px wide and keeps the ground flat at 4 px', () => {
    const scene = replaySceneOf(
      highlight([offense('air', 30, 42), offense('ground', 42, 55), offense('kick', 55, 100)])
    );

    expect(scene.segments.map(({ arc, width }) => [arc > 0, width])).toEqual([
      [true, 3],
      [false, 4],
      [true, 3],
    ]);
  });

  it('lifts a deep pass higher than a short one, and a kick higher than both', () => {
    const [short] = replaySceneOf(highlight([offense('air', 30, 35)])).segments;
    const [deep] = replaySceneOf(highlight([offense('air', 30, 75)])).segments;
    const [kick] = replaySceneOf(highlight([offense('kick', 30, 75)])).segments;

    expect(short!.arc).toBeCloseTo(0.2325);
    expect(deep!.arc).toBeCloseTo(0.32);
    expect(kick!.arc).toBe(0.6);
  });

  it('gives each segment the team that has the ball', () => {
    const scene = replaySceneOf(
      highlight([offense('air', 45, 63), { kind: 'ground', from: 63, to: 45, team: 'defense' }], {
        offenseIsHome: false,
      })
    );

    expect(scene.segments.map(({ team }) => team)).toEqual(['away', 'home']);
  });

  it("points the scene the way the offense attacks in the highlight's quarter", () => {
    expect(replaySceneOf(highlight([], { quarter: 1 })).attacksRight).toBe(true);
    expect(replaySceneOf(highlight([], { quarter: 2 })).attacksRight).toBe(false);
  });

  it('labels the badge with the highlight, in the color of the team that made it', () => {
    const scene = replaySceneOf(highlight([], { teamIsHome: false, label: 'INTERCEPTION' }));

    expect(scene.badge).toEqual({ label: 'INTERCEPTION', team: 'away', withAbbreviation: true });
  });
});

// A routine play replayed at a highlight's pace would still be moving when its 1.2 s were up.
describe('replaySceneOf, a routine play', () => {
  const routine = (segments: PathSegment[] | null): FieldHighlight => {
    const { path, ...rest } = highlight(segments ?? [], {
      kind: 'routine',
      label: '',
      snap: { lineOfScrimmage: 30, firstDownMarker: 40 },
      routine: { badge: [{ team: 'home' }, ' +9 YARDS'], team: 'home' },
    });
    return segments === null || !path ? rest : { ...rest, path };
  };

  it('plays a short pass faster, so the ball stops by 900 ms, with no big word', () => {
    const scene = replaySceneOf(routine([offense('air', 30, 36), offense('ground', 36, 39)]));

    expect(scene.stop).toBeCloseTo(900);
    expect(scene.segments[0]?.start).toBeCloseTo(200 * (900 / 930));
    expect(scene.word).toBeNull();
  });

  it('plays a short run at its own pace', () => {
    const scene = replaySceneOf(routine([offense('ground', 30, 34)]));

    expect(scene.stop).toBe(450);
  });

  it("wears the design's badge, the team's abbreviation where it goes", () => {
    expect(replaySceneOf(routine([offense('ground', 30, 39)])).badge).toEqual({
      label: '',
      parts: [{ team: 'home' }, ' +9 YARDS'],
      team: 'home',
      withAbbreviation: false,
    });
  });

  it('keeps a play that went nowhere still on its line, with no trail', () => {
    const scene = replaySceneOf(routine(null));

    expect(scene.segments).toHaveLength(1);
    expect(scene.segments[0]).toMatchObject({
      from: { yard: 30, lane: 0.5 },
      to: { yard: 30, lane: 0.5 },
      width: 0,
    });
  });
});

describe('replaySceneOf, the side of a pass', () => {
  const pass = (side?: 'left' | 'middle' | 'right'): PathSegment[] => [
    { ...offense('air', 30, 44), ...(side ? { side } : {}) },
    offense('ground', 44, 52),
  ];

  it('throws the ball toward the side the engine chose and runs on from where it landed', () => {
    const left = replaySceneOf(highlight(pass('left')));
    const right = replaySceneOf(highlight(pass('right')));

    expect(left.segments[0]).toMatchObject({ from: { lane: 0.5 }, to: { lane: 0.28 } });
    expect(left.segments[1]).toMatchObject({ from: { lane: 0.28 }, to: { lane: 0.28 } });
    expect(right.segments[0]).toMatchObject({ to: { lane: 0.72 } });
  });

  it('keeps a pass with no side, or thrown to the middle, up the middle', () => {
    for (const scene of [
      replaySceneOf(highlight(pass())),
      replaySceneOf(highlight(pass('middle'))),
    ]) {
      expect(scene.segments[0]).toMatchObject({ from: { lane: 0.5 }, to: { lane: 0.5 } });
      expect(scene.segments[1]).toMatchObject({ from: { lane: 0.5 } });
    }
  });
});
