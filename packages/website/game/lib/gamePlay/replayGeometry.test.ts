import { describe, expect, it } from 'vitest';

import { arcHeight, ballAngle, poseAt, toScreen, trailPoints } from './replayGeometry';
import type { SceneSegment } from './replayTypes';

// 1200 px wide: 10 px a yard, the left end line at 0 and the left goal line at 100
const SIZE = { width: 1200, height: 260 };

const segment = (kind: SceneSegment['kind'], from: number, to: number, arc = 0): SceneSegment => ({
  kind,
  from: { yard: from, lane: 0.5 },
  to: { yard: to, lane: 0.5 },
  team: 'home',
  start: 200,
  end: 880,
  arc,
  width: kind === 'ground' ? 4 : 3,
});

describe('toScreen', () => {
  it("places the offense's yard line and lane on the drawn field, both ways", () => {
    expect(toScreen({ yard: 35, lane: 0.25 }, SIZE, true)).toEqual({ x: 450, y: 65 });
    // Attacking left, the field turns around: its 35 is 65 yards from the left goal line and its
    // left sideline is at the bottom of the screen
    expect(toScreen({ yard: 35, lane: 0.25 }, SIZE, false)).toEqual({ x: 750, y: 195 });
  });
});

describe('arcHeight', () => {
  it("rises by its share of the field's height, never more than 45% of its chord", () => {
    expect(arcHeight(segment('air', 30, 50, 0.3), SIZE, true)).toBeCloseTo(78);
    expect(arcHeight(segment('air', 30, 35, 0.3), SIZE, true)).toBeCloseTo(22.5);
    expect(arcHeight(segment('ground', 30, 50), SIZE, true)).toBe(0);
  });
});

describe('poseAt', () => {
  it('bows an arc upward, highest at its middle, over its ground line', () => {
    const pose = poseAt(segment('air', 30, 50, 0.3), 0.5, SIZE, true);

    expect(pose.ground).toEqual({ x: 500, y: 130 });
    expect(pose.lift).toBeCloseTo(78);
    expect(pose.y).toBeCloseTo(130 - 78);
  });

  it('hops a bounce twice, the second hop 45% as high as the first', () => {
    // 10 px high on the 260 px field
    const bounce = segment('bounce', 46, 50, 10 / 260);

    expect(poseAt(bounce, 0.275, SIZE, true).lift).toBeCloseTo(10);
    expect(poseAt(bounce, 0.55, SIZE, true).lift).toBeCloseTo(0);
    expect(poseAt(bounce, 0.775, SIZE, true).lift).toBeCloseTo(4.5);
    expect(poseAt(bounce, 1, SIZE, true).lift).toBeCloseTo(0);
  });

  it('keeps a ground segment on the ground', () => {
    const pose = poseAt(segment('ground', 30, 50), 0.25, SIZE, false);

    expect(pose).toEqual({ x: 750, y: 130, ground: { x: 750, y: 130 }, lift: 0 });
  });

  it("runs a run's cut through its curve, ending at its end", () => {
    const run: SceneSegment = {
      ...segment('ground', 30, 40),
      bend: [
        { yard: 37, lane: 0.53 },
        { yard: 39, lane: 0.56 },
      ],
      to: { yard: 40, lane: 0.64 },
    };

    expect(poseAt(run, 1, SIZE, true)).toMatchObject({ x: 500, y: 0.64 * 260 });
    expect(poseAt(run, 0.5, SIZE, true).y).toBeGreaterThan(130);
  });
});

describe('trailPoints', () => {
  it('samples the path drawn so far and, for an arc, its shadow on the ground', () => {
    const { trail, ground } = trailPoints(segment('air', 30, 50, 0.3), 1, SIZE, true);
    const points = trail.split(' ');

    expect(points).toHaveLength(41);
    expect(points[0]).toBe('400.0,130.0');
    expect(points.at(-1)).toBe('600.0,130.0');
    expect(ground.split(' ').every((point) => point.endsWith(',130.0'))).toBe(true);
  });
});

describe('ballAngle', () => {
  it('points the ball the way it travels', () => {
    expect(ballAngle(segment('ground', 30, 50), 0.5, SIZE, true)).toBeCloseTo(0);
    expect(Math.abs(ballAngle(segment('ground', 30, 50), 0.5, SIZE, false))).toBeCloseTo(180);
    expect(ballAngle(segment('air', 30, 50, 0.3), 0.1, SIZE, true)).toBeLessThan(-30);
  });
});
