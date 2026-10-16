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
  it('throws a pass in 680 ms, holds 80 ms at the catch, then runs 25 ms a yard', () => {
    const scene = replaySceneOf(highlight([offense('air', 30, 42), offense('ground', 42, 55)]));

    expect(scene.segments.map(({ start, end }) => [start, end])).toEqual([
      [200, 880],
      [960, 1285],
    ]);
    expect(scene.stop).toBe(1285);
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
