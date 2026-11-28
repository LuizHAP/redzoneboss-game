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
import type { MinimumActiveTeam } from './types';
import type { PoolPlayer } from '../planAiSignings/planAiSignings';

const NO_QB = ['QB', 'QB', 'TE', 'LT'];
const noQb = (space?: number) => team('a', depthWithout('a', NO_QB), space);

const signed = (teams: MinimumActiveTeam[], pool: PoolPlayer[]) =>
  planMinimumActive(teams, pool, MIN).signings.map((s) => s.playerId);

describe('planMinimumActive: the weakest positions first', () => {
  it('signs at a position missing a starter, even with a better free agent elsewhere', () => {
    expect(signed([noQb()], [free('wr', 'WR', 95), free('qb', 'QB', 50)])).toEqual(['qb']);
  });

  it('fills a missing starter before a missing backup', () => {
    expect(signed([noQb()], [free('te', 'TE', 95), free('qb', 'QB', 50)])).toEqual(['qb']);
  });

  it('measures the needs again after each signing', () => {
    const backups = team('a', depthWithout('a', ['TE', 'LT', 'LG', 'C', 'RG']));
    const pool = [free('c1', 'C', 70), free('c2', 'C', 69), free('lg', 'LG', 50)];
    expect(signed([backups], pool)).toEqual(['c1', 'lg']);
  });

  it('moves to the next weakest position when nobody is affordable at the first', () => {
    const pool = [free('qb', 'QB', 80, 30 * MIN), free('wr', 'WR', 60), free('te', 'TE', 50)];
    expect(signed([noQb(5 * MIN)], pool)).toEqual(['te']);
  });

  it('still signs at a position the market does not rank, such as long snapper', () => {
    const pool = [free('qb', 'QB', 80, 30 * MIN), free('ls', 'LS', 50)];
    expect(signed([noQb(5 * MIN)], pool)).toEqual(['ls']);
  });
});

describe('planMinimumActive: specialists', () => {
  it.each(['K', 'P'])(
    'never signs a second %s, so the free-agent specialists stay for a team that has none',
    (position) => {
      const short = team('a', depthWithout('a', [position, 'TE', 'LT', 'LG']));
      const pool = [free('spec', position, 90), free('wr', 'WR', 50)];
      expect(signed([short], pool)).toEqual(['wr']);
    }
  );
});

describe('planMinimumActive: the cap', () => {
  const shortByThree = (space: number) =>
    team('a', depthWithout('a', [...NO_QB, 'RB', 'FB']), space);

  it('keeps room for the rest at the veteran minimum instead of signing a star', () => {
    const pool = [
      free('star', 'QB', 90, 2 * MIN),
      free('qb', 'QB', 50),
      free('te', 'TE', 50),
      free('lt', 'LT', 50),
      free('rb', 'RB', 50),
    ];
    const plan = planMinimumActive([shortByThree(3 * MIN)], pool, MIN);
    expect(plan.signings).toHaveLength(3);
    expect(plan.signings.map((s) => s.playerId)).not.toContain('star');
    expect(plan.signings.every((s) => s.salary === MIN)).toBe(true);
  });

  it('signs above the minimum when nobody asks the minimum and the player fits the space', () => {
    expect(signed([shortByThree(3 * MIN)], [free('qb', 'QB', 70, 1.5 * MIN)])).toEqual(['qb']);
  });

  it('signs nobody above the minimum when that would leave the rest over the cap', () => {
    const tight = team('a', depthWithout('a', [...NO_QB, 'RB', 'FB', 'LG']), 2.5 * MIN);
    const pool = [...plentyOfFreeAgents(), free('qb14', 'QB', 90, 1.4 * MIN)];
    const plan = planMinimumActive([tight], pool, MIN);
    expect(plan.signings).toHaveLength(4);
    expect(plan.signings.map((s) => s.playerId)).not.toContain('qb14');
    expect(plan.signings.every((s) => s.salary === MIN)).toBe(true);
  });

  it('reaches the minimum past a tight cap with veteran-minimum signings only', () => {
    const tight = team('a', depthWithout('a', [...NO_QB, 'RB', 'FB', 'LG']), 2 * MIN);
    const plan = planMinimumActive([tight], plentyOfFreeAgents(), MIN);
    expect(plan.signings).toHaveLength(4);
    expect(plan.signings.every((s) => s.salary === MIN)).toBe(true);
  });
});

describe('planMinimumActive: over the cap only at the veteran minimum', () => {
  it('signs a free agent asking the minimum for a team over the cap, on that ask', () => {
    const plan = planMinimumActive([noQb(-5 * MIN)], [free('qb', 'QB', 60)], MIN);
    expect(plan.signings).toEqual([
      { teamId: 'a', playerId: 'qb', salary: MIN, years: 2, squad: 'active' },
    ]);
  });

  it('does not sign a free agent asking more than the minimum for a team over the cap', () => {
    const pool = [free('qb', 'QB', 80, MIN + 10_000), free('te', 'TE', 50)];
    expect(signed([noQb(-5 * MIN)], pool)).toEqual(['te']);
  });

  it('picks among the minimum asks by the needs order', () => {
    expect(signed([noQb(-5 * MIN)], [free('wr', 'WR', 95), free('qb', 'QB', 50)])).toEqual(['qb']);
  });

  it('stays short only when no free agent asking the minimum is left', () => {
    const shortByThree = team('a', depthWithout('a', [...NO_QB, 'RB', 'FB']), -MIN);
    const pool = [free('qb', 'QB', 50), free('te', 'TE', 50), free('rb', 'RB', 90, 2 * MIN)];
    expect(signed([shortByThree], pool)).toEqual(['qb', 'te']);
  });
});

describe('planMinimumActive: the same input gives the same plan', () => {
  it('whatever the order of the teams, the pool and the rosters', () => {
    const teams = [
      team('b', [...depthWithout('b', [...NO_QB, 'RB']), ...practice('b', [60, 60])], 3 * MIN),
      team('a', depthWithout('a', [...NO_QB, 'RB', 'FB', 'LG']), MIN),
      team('c', depthWithout('c', ['TE', 'LT', 'LG', 'C', 'RG']), -MIN),
    ];
    const pool = [...plentyOfFreeAgents(), free('star', 'QB', 90, 2 * MIN)];
    const plan = planMinimumActive(teams, pool, MIN);
    expect(plan.signings.length).toBeGreaterThan(0);
    expect(plan.promotions).toHaveLength(2);
    expect(planMinimumActive(teams, pool, MIN)).toEqual(plan);
    const reversed = [...teams].reverse().map((t) => ({ ...t, roster: [...t.roster].reverse() }));
    expect(planMinimumActive(reversed, [...pool].reverse(), MIN)).toEqual(plan);
  });
});
