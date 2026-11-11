import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { planAiSignings, type AiTeam, type PoolPlayer } from './planAiSignings';

function team(teamId: string, over: Partial<AiTeam> = {}): AiTeam {
  return {
    teamId,
    space: 20_000_000,
    activeCount: 50,
    practiceSquadCount: 10,
    overallsByPosition: { QB: [70], WR: [60, 60, 60], CB: [70, 70, 70] },
    ...over,
  };
}

function free(
  playerId: string,
  position: string,
  overall: number,
  askSalary = 2_000_000
): PoolPlayer {
  return { playerId, position, overall, askSalary, askYears: 2 };
}

const teams = Array.from({ length: 12 }, (_, i) => team(`t${String(i).padStart(2, '0')}`));
const pool = [
  free('wr1', 'WR', 80),
  free('wr2', 'WR', 75),
  free('k1', 'K', 70),
  free('qb1', 'QB', 90),
];

describe('planAiSignings', () => {
  it('plans the same market for the same seed', () => {
    const a = planAiSignings(teams, pool, createRandomGenerator(7));
    const b = planAiSignings(teams, pool, createRandomGenerator(7));
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
  });

  it('signs a free agent at most once', () => {
    const signings = planAiSignings(teams, pool, createRandomGenerator(1));
    const ids = signings.map((s) => s.playerId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('signs for the weakest position first', () => {
    const only = [team('a', { overallsByPosition: { QB: [90], WR: [90, 90, 90], K: [] } })];
    const signings = planAiSignings(only, pool, { next: () => 0 } as never);
    expect(signings[0]?.playerId).toBe('k1');
  });

  it('never passes the cap', () => {
    const poor = [team('a', { space: 2_500_000 })];
    const signings = planAiSignings(poor, pool, { next: () => 0 } as never);
    const total = signings.reduce((sum, s) => sum + s.salary, 0);
    expect(total).toBeLessThanOrEqual(2_500_000);
  });

  it('signs nobody for a team without space or with a full roster', () => {
    const stuck = [team('a', { space: 0 }), team('b', { activeCount: 53, practiceSquadCount: 16 })];
    expect(planAiSignings(stuck, pool, { next: () => 0 } as never)).toEqual([]);
  });

  it('puts the player on the practice squad when the active roster is full', () => {
    const full = [team('a', { activeCount: 53, practiceSquadCount: 3 })];
    const [first] = planAiSignings(full, pool, { next: () => 0 } as never);
    expect(first?.squad).toBe('practice_squad');
  });

  it('never fills past the roster limits however long it runs', () => {
    let state = [team('a', { activeCount: 52, practiceSquadCount: 15 })];
    const many = Array.from({ length: 20 }, (_, i) => free(`w${i}`, 'WR', 90 - i));
    const signings = planAiSignings(state, many, { next: () => 0 } as never);
    expect(signings.length).toBeLessThanOrEqual(2);
    state = [];
  });
});
