import { describe, expect, it } from 'vitest';

import { catchRunMs, groundMs, markProgress, segmentProgress } from './replayTimeline';
import type { SceneSegment } from './replayTypes';

const timed = (kind: SceneSegment['kind'], bend = false): SceneSegment => ({
  kind,
  from: { yard: 30, lane: 0.5 },
  to: { yard: 40, lane: 0.5 },
  ...(bend
    ? {
        bend: [
          { yard: 36, lane: 0.5 },
          { yard: 38, lane: 0.5 },
        ],
      }
    : {}),
  team: 'home',
  start: 200,
  end: 1000,
  arc: 0,
  width: 4,
});

describe('groundMs', () => {
  it('carries the ball 25 ms a yard, between 250 and 750 ms', () => {
    expect(groundMs(16)).toBe(400);
    expect(groundMs(-16)).toBe(400);
    expect(groundMs(3)).toBe(250);
    expect(groundMs(60)).toBe(750);
  });
});

describe('catchRunMs', () => {
  it('runs after a catch 18 ms a yard, between 200 and 550 ms', () => {
    expect(catchRunMs(20)).toBe(360);
    expect(catchRunMs(-20)).toBe(360);
    expect(catchRunMs(4)).toBe(200);
    expect(catchRunMs(50)).toBe(550);
  });
});

describe('segmentProgress', () => {
  it('flies at a steady pace and slows to a stop on the ground', () => {
    expect(segmentProgress(timed('air'), 600)).toBeCloseTo(0.5);
    expect(segmentProgress(timed('ground'), 600)).toBeCloseTo(0.875);
    expect(segmentProgress(timed('ground', true), 400)).toBeCloseTo(0.125);
  });

  it('holds the ball at the start before its time and at the end after it', () => {
    expect(segmentProgress(timed('air'), 0)).toBe(0);
    expect(segmentProgress(timed('ground'), 5000)).toBe(1);
  });
});

describe('markProgress', () => {
  it('brings a mark in over 160 ms', () => {
    expect(markProgress(880, 880)).toBe(0);
    expect(markProgress(880, 960)).toBeCloseTo(0.875);
    expect(markProgress(880, 1040)).toBe(1);
  });
});
