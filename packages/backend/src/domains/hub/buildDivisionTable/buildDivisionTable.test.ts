import { describe, it, expect } from 'vitest';

import { buildDivisionTable } from './buildDivisionTable';
import type { DivisionTableInput } from './types';

function row(
  id: string,
  stats: Partial<Omit<DivisionTableInput, 'team'>> = {}
): DivisionTableInput {
  return {
    team: {
      id,
      city: 'City',
      name: id,
      abbreviation: id.toUpperCase(),
      primaryColor: '#000000',
      secondaryColor: '#FFFFFF',
      logoUrl: null,
    },
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    ...stats,
  };
}

describe('buildDivisionTable', () => {
  it('breaks equal wins by point differential, over the server order', () => {
    const serverOrder = [
      row('gb', { wins: 3, losses: 3, pointsFor: 131, pointsAgainst: 127 }),
      row('det', { wins: 4, losses: 2, pointsFor: 150, pointsAgainst: 120 }),
      row('min', { wins: 3, losses: 3, pointsFor: 140, pointsAgainst: 110 }),
      row('chi', { wins: 1, losses: 5, pointsFor: 90, pointsAgainst: 160 }),
    ];

    const table = buildDivisionTable(serverOrder);

    expect(table.map((r) => [r.team.id, r.position])).toEqual([
      ['det', 1],
      ['min', 2],
      ['gb', 3],
      ['chi', 4],
    ]);
  });

  it('keeps the server order on a full tie', () => {
    const serverOrder = [
      row('b', { wins: 2, pointsFor: 50, pointsAgainst: 40 }),
      row('a', { wins: 2, pointsFor: 30, pointsAgainst: 20 }),
    ];

    expect(buildDivisionTable(serverOrder).map((r) => r.team.id)).toEqual(['b', 'a']);
  });

  it('counts a tie as half a win in the win percentage', () => {
    const [only] = buildDivisionTable([row('gb', { wins: 1, ties: 1 })]);

    expect(only!.winPercentage).toBe(0.75);
  });

  it('gives the point differential', () => {
    const [only] = buildDivisionTable([row('gb', { pointsFor: 98, pointsAgainst: 110 })]);

    expect(only!.pointDifferential).toBe(-12);
  });

  it('gives zeros to a team with no stats row', () => {
    const [only] = buildDivisionTable([row('gb')]);

    expect(only).toMatchObject({
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      winPercentage: 0,
      pointDifferential: 0,
      position: 1,
    });
  });
});
