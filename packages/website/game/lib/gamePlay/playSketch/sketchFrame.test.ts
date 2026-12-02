import type { PlaySketch } from '@endzone/shared/types/playSketch';
import { describe, expect, it } from 'vitest';

import { sketchFrame, toField } from './sketchFrame';
import { momentOf, replayRunOf, sketchRunOf } from './sketchTiming';

const player = (
  id: string,
  side: 'offense' | 'defense',
  keys: PlaySketch['ball'],
  route = false
) => ({
  id,
  number: 1,
  name: id,
  position: 'WR',
  overall: 80,
  side,
  keys,
  route,
});

const sketch: PlaySketch = {
  formation: 'shotgun',
  alignment: 'nickel',
  players: [
    player(
      'wr',
      'offense',
      [
        [0, 40, 10],
        [0.12, 40, 10],
        [0.6, 52, 15],
        [1, 56, 16],
      ],
      true
    ),
    player('cb', 'defense', [
      [0, 47, 10],
      [0.12, 47, 10],
      [1, 57, 16],
    ]),
  ],
  ball: [
    [0, 40, 26.65],
    [0.12, 40, 26.65],
    [0.4, 34, 26.65],
    [0.6, 52, 15],
    [1, 56, 16],
  ],
  air: [0.4, 0.6],
  hotId: 'wr',
  named: [
    { id: 'wr', role: 'receiver', from: 0.56 },
    { id: 'cb', role: 'tackler', from: 0.9 },
  ],
  endT: 0.95,
};

describe('toField', () => {
  it('places the offense going right as it is and flips it going left', () => {
    expect(toField(40, 0, true)).toEqual([50 / 120, 0]);
    expect(toField(40, 0, false)).toEqual([70 / 120, 1]);
  });
});

describe('sketchFrame', () => {
  it('stands everyone in the line-up before the snap, with no routes yet', () => {
    const frame = sketchFrame(sketch, 0, true);
    expect(frame.players[0]).toMatchObject({ x: 50 / 120, y: 10 / 53.3 });
    expect(frame.routes).toEqual([]);
    expect(frame.labelled).toEqual([]);
  });

  it('lifts the ball in the air and draws the route run so far', () => {
    const frame = sketchFrame(sketch, 0.5, true);
    expect(frame.ball.lift).toBeGreaterThan(0.9);
    expect(frame.routes).toHaveLength(1);
    expect(frame.routes[0]!.hot).toBe(true);
    expect(frame.routes[0]!.points[0]).toEqual([50 / 120, 10 / 53.3]);
  });

  it('ends on the last keys with the named players labelled', () => {
    const frame = sketchFrame(sketch, 1, true);
    expect(frame.ball).toEqual({ x: 66 / 120, y: 16 / 53.3, lift: 0 });
    expect(frame.labelled).toEqual(['wr', 'cb']);
  });
});

describe('sketchFrame on a kick', () => {
  it('labels the kicker, the punter and the returner but never a rusher', () => {
    const kick: PlaySketch = {
      ...sketch,
      formation: 'punt',
      alignment: 'punt_return',
      named: [
        { id: 'wr', role: 'punter', from: 0 },
        { id: 'cb', role: 'returner', from: 0.5 },
        { id: 'wr', role: 'kicker', from: 0 },
        { id: 'rush', role: 'rusher', from: 0.4 },
      ],
    };
    expect(sketchFrame(kick, 0.9, true).labelled).toEqual(['wr', 'cb', 'wr']);
  });
});

describe('sketch timing', () => {
  it('starts a fast play at the snap and a detailed one at the line-up', () => {
    expect(sketchRunOf('fast', 1200)).toEqual({ from: 0.12, duration: 1200 });
    expect(sketchRunOf('detailed', 1200)).toEqual({ from: 0, duration: 4200 });
    expect(sketchRunOf('instant', 1200)).toBeNull();
  });

  it('slows a replay down in slow motion', () => {
    expect(replayRunOf(true).duration).toBeCloseTo(4200 * 2.2);
    expect(momentOf(replayRunOf(false), 2100)).toBeCloseTo(0.5);
    expect(momentOf({ from: 0.12, duration: 1000 }, 5000)).toBe(1);
  });
});
