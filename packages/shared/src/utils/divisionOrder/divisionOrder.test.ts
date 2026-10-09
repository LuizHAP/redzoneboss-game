import { describe, it, expect } from 'vitest';

import { divisionOrder } from './divisionOrder';

describe('divisionOrder', () => {
  it('puts more wins first', () => {
    const rows = [
      { id: 'a', wins: 2, pointsFor: 100, pointsAgainst: 50 },
      { id: 'b', wins: 5, pointsFor: 10, pointsAgainst: 90 },
    ];

    expect([...rows].sort(divisionOrder).map((r) => r.id)).toEqual(['b', 'a']);
  });

  it('breaks equal wins by point differential', () => {
    const rows = [
      { id: 'a', wins: 3, pointsFor: 100, pointsAgainst: 110 },
      { id: 'b', wins: 3, pointsFor: 120, pointsAgainst: 90 },
      { id: 'c', wins: 3, pointsFor: 100, pointsAgainst: 100 },
    ];

    expect([...rows].sort(divisionOrder).map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });

  it('keeps the input order on a full tie', () => {
    const rows = [
      { id: 'first', wins: 4, pointsFor: 100, pointsAgainst: 80 },
      { id: 'second', wins: 4, pointsFor: 90, pointsAgainst: 70 },
      { id: 'third', wins: 4, pointsFor: 50, pointsAgainst: 30 },
    ];

    expect([...rows].sort(divisionOrder).map((r) => r.id)).toEqual(['first', 'second', 'third']);
  });

  it('counts null wins and points as 0', () => {
    const rows = [
      { id: 'nulls', wins: null, pointsFor: null, pointsAgainst: null },
      { id: 'loser', wins: 0, pointsFor: 10, pointsAgainst: 20 },
      { id: 'winner', wins: 1, pointsFor: null, pointsAgainst: 3 },
    ];

    expect([...rows].sort(divisionOrder).map((r) => r.id)).toEqual(['winner', 'nulls', 'loser']);
  });
});
