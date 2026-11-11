import { describe, expect, it } from 'vitest';

import { capSummary, type CapPlayer } from './capSummary';

function player(id: string, salary: number, contractYears: number): CapPlayer {
  return { playerId: id, name: id, position: 'WR', overall: 70, age: 25, salary, contractYears };
}

describe('capSummary', () => {
  const players = [player('a', 10, 1), player('b', 30, 3), player('c', 20, 1), player('d', 5, 2)];

  it('adds the payroll and leaves the space under the cap', () => {
    const summary = capSummary(players, 100, 50);
    expect(summary.payroll).toBe(65);
    expect(summary.space).toBe(35);
  });

  it('says how much is missing to reach the floor', () => {
    expect(capSummary(players, 100, 80).belowFloorBy).toBe(15);
    expect(capSummary(players, 100, 65).belowFloorBy).toBeNull();
  });

  it('lists only the contracts with one year left, biggest first', () => {
    expect(capSummary(players, 100, 50).expiring.map((c) => c.playerId)).toEqual(['c', 'a']);
  });

  it('lists the biggest salaries first and at most five', () => {
    const many = Array.from({ length: 8 }, (_, i) => player(`p${i}`, i + 1, 2));
    expect(capSummary(many, 100, 1).topSalaries.map((c) => c.salary)).toEqual([8, 7, 6, 5, 4]);
  });

  it('has a negative space when the payroll passes the cap', () => {
    expect(capSummary(players, 60, 50).space).toBe(-5);
  });
});
