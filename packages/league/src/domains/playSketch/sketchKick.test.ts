import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { sketchKick } from './sketchKick';
import type { KickInput } from './types';

const rosters = () => ({ kicking: kickTestRoster('tb'), receiving: kickTestRoster('atl') });

const PUNT: KickInput = {
  kind: 'punt',
  los: 40,
  kickYards: 45,
  returnYards: 8,
  isTouchback: false,
  isFairCatch: false,
  isReturnTouchdown: false,
  receivingYardLine: 23,
  punterId: 'tb-p',
};
const FIELD_GOAL: KickInput = { kind: 'field_goal', los: 80, result: 'good', kickerId: 'tb-k' };
const KICKOFF: KickInput = {
  kind: 'kickoff',
  kickDistance: 62,
  isTouchback: false,
  isReturnTouchdown: false,
  startingYardLine: 27,
};
const EXTRA_POINT: KickInput = { kind: 'extra_point', los: 85, result: 'good', kickerId: 'tb-k' };

describe('sketchKick for punts, field goals and extra points', () => {
  it.each([PUNT, FIELD_GOAL, EXTRA_POINT])('lays out 22 distinct players ($kind)', (input) => {
    const sketch = sketchKick(input, rosters(), createRandomGenerator(7))!;
    expect(sketch.players).toHaveLength(22);
    expect(new Set(sketch.players.map((p) => p.id)).size).toBe(22);
    expect(sketch.players.filter((p) => p.side === 'offense')).toHaveLength(11);
    expect(sketch.players.every((p) => !p.route)).toBe(true);
    expect(sketch.air).not.toBeNull();
    for (const p of sketch.players) {
      expect(p.keys[0]).toEqual([0, p.keys[0]![1], p.keys[0]![2]]);
      expect(p.keys.every((k, i) => i === 0 || k[0] >= p.keys[i - 1]![0])).toBe(true);
    }
  });

  it('draws a punt from the punter, the depth chart snapper and returner', () => {
    const sketch = sketchKick(PUNT, rosters(), createRandomGenerator(7))!;
    expect(sketch).toMatchObject({ formation: 'punt', alignment: 'punt_return' });
    const ids = sketch.players.map((p) => p.id);
    expect(ids).toContain('tb-ls');
    expect(ids).toContain('atl-pr');
    expect(sketch.named.map((n) => n.id).sort()).toEqual(['atl-pr', 'tb-p']);
  });

  it('draws a field goal and an extra point from the credited kicker', () => {
    const fg = sketchKick(
      { ...FIELD_GOAL, kickerId: 'tb-x3' },
      rosters(),
      createRandomGenerator(7)
    )!;
    expect(fg).toMatchObject({ formation: 'field_goal', alignment: 'field_goal_block' });
    expect(fg.hotId).toBe('tb-x3');
    expect(fg.named).toEqual([{ id: 'tb-x3', role: 'kicker', from: 0 }]);
    const xp = sketchKick(EXTRA_POINT, rosters(), createRandomGenerator(7))!;
    expect(xp.hotId).toBe('tb-k');
  });

  it('names a block rusher besides the kicker', () => {
    const sketch = sketchKick(
      { ...FIELD_GOAL, result: 'blocked' },
      rosters(),
      createRandomGenerator(7)
    )!;
    expect(sketch.named.map((n) => n.role).sort()).toEqual(['kicker', 'rusher']);
  });

  it('is null for a roster too small to line up', () => {
    const small = rosters();
    small.receiving.players = small.receiving.players.slice(0, 8);
    expect(sketchKick(PUNT, small, createRandomGenerator(7))).toBeNull();
  });

  it.each([PUNT, FIELD_GOAL, EXTRA_POINT, KICKOFF])(
    'is null, not a throw, when a role cannot be filled ($kind)',
    (input) => {
      const unfit = rosters();
      unfit.kicking.starters.specialTeams = { k: 'none', p: 'none' };
      unfit.kicking.players.forEach((p) => {
        p.injury = { type: 'knee', severity: 'minor', gamesOut: 1 };
      });
      expect(sketchKick(input, unfit, createRandomGenerator(7))).toBeNull();
    }
  );

  it('gives the same sketch for the same seed and another for another', () => {
    const a = sketchKick(PUNT, rosters(), createRandomGenerator(7));
    expect(sketchKick(PUNT, rosters(), createRandomGenerator(7))).toEqual(a);
    expect(sketchKick(PUNT, rosters(), createRandomGenerator(8))).not.toEqual(a);
  });
});
