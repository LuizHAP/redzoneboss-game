import { describe, expect, it } from 'vitest';

import { planRequiredPositions } from './planRequiredPositions';
import type { RequiredPositionTeam, RosterEntry } from './types';
import type { PoolPlayer } from '../planAiSignings/planAiSignings';

const LIMITS = { active: 53, practiceSquad: 16 };

function entry(playerId: string, position: string, over: Partial<RosterEntry> = {}): RosterEntry {
  return {
    playerId,
    position,
    squad: 'active',
    overall: 60,
    ceiling: 60,
    isStarter: false,
    salary: 1_000_000,
    ...over,
  };
}

function covered(prefix: string): RosterEntry[] {
  return [entry(`${prefix}-k`, 'K', { overall: 70 }), entry(`${prefix}-p`, 'P', { overall: 70 })];
}

function team(teamId: string, roster: RosterEntry[], space = 10_000_000): RequiredPositionTeam {
  return { teamId, space, roster };
}

function free(
  playerId: string,
  position: string,
  overall: number,
  askSalary = 1_000_000
): PoolPlayer {
  return { playerId, position, overall, askSalary, askYears: 2 };
}

function filler(prefix: string, count: number, over: Partial<RosterEntry> = {}): RosterEntry[] {
  return Array.from({ length: count }, (_, i) =>
    entry(`${prefix}${String(i).padStart(2, '0')}`, 'WR', over)
  );
}

function fullTeam(teamId: string, extra: RosterEntry[], space?: number): RequiredPositionTeam {
  return team(
    teamId,
    [
      ...extra,
      ...filler(`${teamId}-f`, LIMITS.active - extra.filter((e) => e.squad === 'active').length),
    ],
    space
  );
}

describe('planRequiredPositions: free agents', () => {
  it('signs the best affordable free agent kicker for a team without one', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P')])],
      [free('k-low', 'K', 60), free('k-high', 'K', 80), free('k-pricey', 'K', 90, 99_000_000)],
      LIMITS
    );
    expect(plan.signings).toEqual([
      { teamId: 'a', playerId: 'k-high', salary: 1_000_000, years: 2, squad: 'active' },
    ]);
    expect(plan.releases).toEqual([]);
  });

  it('breaks an overall tie by player id', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P')])],
      [free('k-b', 'K', 70), free('k-a', 'K', 70)],
      LIMITS
    );
    expect(plan.signings.map((s) => s.playerId)).toEqual(['k-a']);
  });

  it('signs a punter for a team without one', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-k', 'K')])],
      [free('p1', 'P', 65)],
      LIMITS
    );
    expect(plan.signings.map((s) => s.playerId)).toEqual(['p1']);
  });

  it('fills both and never uses a free agent for two teams', () => {
    const plan = planRequiredPositions(
      [team('a', []), team('b', [])],
      [free('k1', 'K', 80), free('k2', 'K', 70), free('p1', 'P', 80), free('p2', 'P', 70)],
      LIMITS
    );
    expect(plan.signings.map((s) => `${s.teamId}:${s.playerId}`)).toEqual([
      'a:k1',
      'a:p1',
      'b:k2',
      'b:p2',
    ]);
  });

  it('leaves a covered team alone', () => {
    const plan = planRequiredPositions([team('a', covered('a'))], [free('k1', 'K', 99)], LIMITS);
    expect(plan).toEqual({ promotions: [], signings: [], releases: [] });
  });

  it('does not count a kicker who is not on the active roster', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P')])],
      [free('k1', 'K', 60)],
      LIMITS
    );
    expect(plan.signings).toHaveLength(1);
  });

  it('only looks at the positions it is given', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P')])],
      [free('k1', 'K', 60)],
      LIMITS,
      ['P']
    );
    expect(plan).toEqual({ promotions: [], signings: [], releases: [] });
    const kicker = planRequiredPositions(
      [team('a', [])],
      [free('k1', 'K', 60), free('p1', 'P', 60)],
      LIMITS,
      ['K']
    );
    expect(kicker.signings.map((s) => s.playerId)).toEqual(['k1']);
  });

  it('gives no move when nobody is available', () => {
    expect(planRequiredPositions([team('a', [])], [], LIMITS)).toEqual({
      promotions: [],
      signings: [],
      releases: [],
    });
  });

  it('signs nobody a team over the cap cannot afford', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P')], -500_000)],
      [free('k1', 'K', 60)],
      LIMITS
    );
    expect(plan.signings).toEqual([]);
  });

  it('plans the same whatever the order of the input', () => {
    const teams = [
      team('b', [entry('b-p', 'P')]),
      team('a', [entry('a-k', 'K', { squad: 'practice_squad' }), entry('a-p', 'P')]),
      team('c', []),
    ];
    const pool = [free('k1', 'K', 70), free('k2', 'K', 70), free('p1', 'P', 60)];
    const first = planRequiredPositions(teams, pool, LIMITS);
    const second = planRequiredPositions(
      [...teams].reverse().map((t) => ({ ...t, roster: [...t.roster].reverse() })),
      [...pool].reverse(),
      LIMITS
    );
    expect(second).toEqual(first);
    expect(planRequiredPositions(teams, pool, LIMITS)).toEqual(first);
  });
});

describe('planRequiredPositions: practice squad promotion', () => {
  it('promotes the practice squad kicker instead of signing a better free agent', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P'), entry('a-k', 'K', { squad: 'practice_squad', overall: 50 })])],
      [free('k-fa', 'K', 90)],
      LIMITS
    );
    expect(plan.promotions).toEqual([{ teamId: 'a', playerId: 'a-k' }]);
    expect(plan.signings).toEqual([]);
  });

  it('promotes the highest overall, ties by player id', () => {
    const plan = planRequiredPositions(
      [
        team('a', [
          entry('a-p', 'P'),
          entry('k3', 'K', { squad: 'practice_squad', overall: 60 }),
          entry('k2', 'K', { squad: 'practice_squad', overall: 60 }),
          entry('k1', 'K', { squad: 'practice_squad', overall: 55 }),
        ]),
      ],
      [],
      LIMITS
    );
    expect(plan.promotions).toEqual([{ teamId: 'a', playerId: 'k2' }]);
  });

  it('promotes the punter and signs a kicker when only the punter is on the practice squad', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P', { squad: 'practice_squad' })])],
      [free('k1', 'K', 60)],
      LIMITS
    );
    expect(plan.promotions).toEqual([{ teamId: 'a', playerId: 'a-p' }]);
    expect(plan.signings.map((s) => s.playerId)).toEqual(['k1']);
  });
});

describe('planRequiredPositions: limits and cap', () => {
  it('releases the lowest-value non-starter of a full roster before a promotion', () => {
    const roster = [
      ...covered('a').filter((e) => e.position === 'P'),
      entry('a-k', 'K', { squad: 'practice_squad' }),
      entry('old', 'WR', { overall: 50, ceiling: 50 }),
      entry('young', 'WR', { overall: 50, ceiling: 80 }),
      entry('star', 'WR', { overall: 40, isStarter: true }),
    ];
    const plan = planRequiredPositions([fullTeam('a', roster)], [], LIMITS);
    expect(plan.releases).toEqual(['old']);
    expect(plan.promotions).toEqual([{ teamId: 'a', playerId: 'a-k' }]);
  });

  it('never releases a starter, the best kicker or punter, or anyone when no one is eligible', () => {
    const roster = [
      entry('a-p', 'P', { overall: 30, isStarter: false }),
      entry('a-k', 'K', { squad: 'practice_squad' }),
      ...filler('s', LIMITS.active - 1, { isStarter: true }),
    ];
    const plan = planRequiredPositions([team('a', roster)], [], LIMITS);
    expect(plan).toEqual({ promotions: [], signings: [], releases: [] });
  });

  it('does not release the only punter to make room', () => {
    const roster = [
      entry('a-p', 'P', { overall: 1 }),
      ...filler('s', LIMITS.active - 1, { isStarter: true }),
    ];
    const plan = planRequiredPositions([team('a', roster)], [free('k1', 'K', 60)], LIMITS);
    expect(plan.releases).not.toContain('a-p');
    expect(plan.signings).toEqual([]);
  });

  it('releases before signing when the roster is full', () => {
    const plan = planRequiredPositions(
      [fullTeam('a', [entry('a-p', 'P'), entry('weak', 'WR', { overall: 10 })])],
      [free('k1', 'K', 60)],
      LIMITS
    );
    expect(plan.releases).toEqual(['weak']);
    expect(plan.signings.map((s) => s.playerId)).toEqual(['k1']);
  });

  it('gives no move when the space is below every ask and nobody can be released', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P', { isStarter: true })], 100_000)],
      [free('k1', 'K', 60, 800_000)],
      LIMITS
    );
    expect(plan).toEqual({ promotions: [], signings: [], releases: [] });
  });

  it('releases a player whose salary covers the cap gap and not one whose salary does not', () => {
    const covers = planRequiredPositions(
      [team('a', [entry('a-p', 'P'), entry('big', 'WR', { salary: 3_000_000 })], 200_000)],
      [free('k1', 'K', 60, 900_000)],
      LIMITS
    );
    expect(covers.releases).toEqual(['big']);
    expect(covers.signings).toHaveLength(1);
    const short = planRequiredPositions(
      [team('a', [entry('a-p', 'P'), entry('small', 'WR', { salary: 100_000 })], 200_000)],
      [free('k1', 'K', 60, 900_000)],
      LIMITS
    );
    expect(short).toEqual({ promotions: [], signings: [], releases: [] });
  });

  it('never leaves a team above a limit or over the cap', () => {
    const roster = [entry('a-p', 'P'), ...filler('w', LIMITS.active - 1, { salary: 2_000_000 })];
    const plan = planRequiredPositions(
      [team('a', roster, 500_000)],
      [free('k1', 'K', 60, 2_400_000)],
      LIMITS
    );
    const active =
      roster.length - plan.releases.length + plan.signings.length + plan.promotions.length;
    const space =
      500_000 +
      roster.filter((e) => plan.releases.includes(e.playerId)).reduce((s, e) => s + e.salary, 0) -
      plan.signings.reduce((s, x) => s + x.salary, 0);
    expect(active).toBeLessThanOrEqual(LIMITS.active);
    expect(space).toBeGreaterThanOrEqual(0);
    expect(plan.signings).toHaveLength(1);
  });

  it('signs a cheaper kicker that fits the cap instead of releasing a player for a better one', () => {
    const plan = planRequiredPositions(
      [team('a', [entry('a-p', 'P'), entry('backup', 'WR', { salary: 1_500_000 })], 500_000)],
      [free('k-a', 'K', 85, 2_000_000), free('k-b', 'K', 70, 400_000)],
      LIMITS
    );
    expect(plan.signings.map((s) => s.playerId)).toEqual(['k-b']);
    expect(plan.releases).toEqual([]);
  });
});
