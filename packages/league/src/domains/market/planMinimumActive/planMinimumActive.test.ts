import { describe, expect, it } from 'vitest';

import {
  MIN,
  depthWithout,
  free,
  plentyOfFreeAgents,
  practice,
  team,
} from './minimumActiveForTest';
import { planMinimumActive } from './planMinimumActive';

const shortBy = (prefix: string, missing: number) =>
  depthWithout(prefix).slice(0, 49 - (3 + missing));

describe('planMinimumActive: reaching the minimum', () => {
  it('leaves a team with 46 or more active players alone', () => {
    const plan = planMinimumActive(
      [team('a', depthWithout('a', ['P', 'LS', 'LS'])), team('b', depthWithout('b'))],
      plentyOfFreeAgents(),
      MIN
    );
    expect(plan).toEqual({ promotions: [], signings: [] });
  });

  it('signs exactly what a team of 40 needs to reach 46, not 53', () => {
    const plan = planMinimumActive([team('a', shortBy('a', 6))], plentyOfFreeAgents(), MIN);
    expect(plan.signings).toHaveLength(6);
    expect(plan.promotions).toEqual([]);
  });

  it('stops at a custom minimum', () => {
    const plan = planMinimumActive([team('a', shortBy('a', 6))], plentyOfFreeAgents(), MIN, 44);
    expect(plan.signings).toHaveLength(4);
  });

  it('signs on the asking contract, to the active roster', () => {
    const plan = planMinimumActive(
      [team('a', shortBy('a', 1))],
      [{ playerId: 'x', position: 'WR', overall: 60, askSalary: MIN + 30_000, askYears: 3 }],
      MIN
    );
    expect(plan.signings).toEqual([
      { teamId: 'a', playerId: 'x', salary: MIN + 30_000, years: 3, squad: 'active' },
    ]);
  });

  it('never signs above the space left and never pushes the payroll over the cap', () => {
    const space = 6.5 * MIN;
    const plan = planMinimumActive(
      [team('a', shortBy('a', 6), space)],
      [
        ...plentyOfFreeAgents(),
        free('star', 'QB', 95, 10 * MIN),
        free('good', 'WR', 80, 3 * MIN),
        free('fine', 'CB', 75, 2 * MIN),
      ],
      MIN
    );
    expect(plan.signings.length).toBeGreaterThan(0);
    expect(plan.signings.reduce((sum, s) => sum + s.salary, 0)).toBeLessThanOrEqual(space);
  });

  it('shares the pool in rounds, in team id order, one player per team', () => {
    const plan = planMinimumActive(
      [team('b', shortBy('b', 2)), team('a', shortBy('a', 2))],
      [free('x1', 'WR', 70), free('x2', 'WR', 69), free('x3', 'WR', 68)],
      MIN
    );
    expect(plan.signings.map((s) => `${s.teamId}:${s.playerId}`)).toEqual(['a:x1', 'b:x2', 'a:x3']);
    expect(new Set(plan.signings.map((s) => s.playerId)).size).toBe(plan.signings.length);
  });
});

describe('planMinimumActive: the practice squad moves up first', () => {
  const better = plentyOfFreeAgents().map((player) => ({ ...player, overall: 90 }));

  it('moves up the 4 best of 6 practice squad players and signs nobody', () => {
    const plan = planMinimumActive(
      [team('a', [...shortBy('a', 4), ...practice('a', [50, 70, 60, 80, 55, 65])])],
      better,
      MIN
    );
    expect(plan.promotions).toEqual(
      ['a-ps3', 'a-ps1', 'a-ps5', 'a-ps2'].map((playerId) => ({ teamId: 'a', playerId }))
    );
    expect(plan.signings).toEqual([]);
  });

  it('moves up the whole practice squad, then signs the rest', () => {
    const plan = planMinimumActive(
      [team('a', [...shortBy('a', 6), ...practice('a', [50, 60])])],
      better,
      MIN
    );
    expect(plan.promotions).toHaveLength(2);
    expect(plan.signings).toHaveLength(4);
  });

  it('breaks an overall tie by player id', () => {
    const plan = planMinimumActive(
      [team('a', [...shortBy('a', 1), ...practice('a', [60, 60, 60]).reverse()])],
      [],
      MIN
    );
    expect(plan.promotions).toEqual([{ teamId: 'a', playerId: 'a-ps0' }]);
  });

  it('moves up only what is missing from a large practice squad', () => {
    const plan = planMinimumActive(
      [team('a', [...shortBy('a', 2), ...practice('a', Array<number>(10).fill(60))])],
      better,
      MIN
    );
    expect(plan.promotions).toHaveLength(2);
    expect(plan.signings).toEqual([]);
  });

  it('moves nobody up on a team already at 46', () => {
    const plan = planMinimumActive(
      [team('a', [...shortBy('a', 0), ...practice('a', [90, 90])])],
      better,
      MIN
    );
    expect(plan).toEqual({ promotions: [], signings: [] });
  });
});
