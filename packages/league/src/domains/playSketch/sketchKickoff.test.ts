import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { sketchKick } from './sketchKick';
import type { KickInput } from './types';

const rosters = () => ({ kicking: kickTestRoster('tb'), receiving: kickTestRoster('atl') });
const KICKOFF: KickInput = {
  kind: 'kickoff',
  kickDistance: 62,
  isTouchback: false,
  isReturnTouchdown: false,
  startingYardLine: 27,
};

describe('sketchKick for a kickoff', () => {
  it('lays out 22 distinct players with the kicker `k` and the returner `kr`', () => {
    const sketch = sketchKick(KICKOFF, rosters(), createRandomGenerator(3))!;
    expect(sketch).toMatchObject({ formation: 'kickoff', alignment: 'kickoff_return' });
    expect(new Set(sketch.players.map((p) => p.id)).size).toBe(22);
    expect(sketch.players.filter((p) => p.side === 'offense')).toHaveLength(11);
    expect(sketch.named.map((n) => n.id).sort()).toEqual(['atl-kr', 'tb-k']);
    expect(sketch.named.find((n) => n.role === 'returner')!.from).toBeGreaterThan(0.4);
    expect(sketch.players.every((p) => !p.route)).toBe(true);
  });

  it('gives the same sketch for the same seed and another for another', () => {
    const a = sketchKick(KICKOFF, rosters(), createRandomGenerator(3));
    expect(sketchKick(KICKOFF, rosters(), createRandomGenerator(3))).toEqual(a);
    expect(sketchKick(KICKOFF, rosters(), createRandomGenerator(4))).not.toEqual(a);
  });
});

describe('sketchKick for an extra point from the 15', () => {
  it.each([
    ['good', undefined],
    ['miss', 'left'],
    ['miss', 'right'],
    ['blocked', undefined],
  ] as const)('a %s try (%s)', (result, missSide) => {
    const sketch = sketchKick(
      {
        kind: 'extra_point',
        los: 85,
        result,
        ...(missSide ? { missSide } : {}),
        kickerId: 'tb-x3',
      },
      rosters(),
      createRandomGenerator(3)
    )!;
    expect(sketch.formation).toBe('field_goal');
    expect(sketch.hotId).toBe('tb-x3');
    expect(new Set(sketch.players.map((p) => p.id)).size).toBe(22);
  });
});
