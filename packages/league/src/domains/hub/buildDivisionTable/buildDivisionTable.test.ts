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
  it('keeps the server order, which already follows the playoff seeds', () => {
    const serverOrder = [
      row('nyj', { wins: 7, losses: 8, ties: 1, pointsFor: 300, pointsAgainst: 320 }),
      row('buf', { wins: 7, losses: 9, pointsFor: 340, pointsAgainst: 300 }),
      row('sf', { wins: 9, losses: 5, ties: 2, pointsFor: 400, pointsAgainst: 350 }),
      row('lar', { wins: 9, losses: 6, ties: 1, pointsFor: 420, pointsAgainst: 300 }),
    ];

    const table = buildDivisionTable(serverOrder);

    expect(table.map((r) => [r.team.id, r.position])).toEqual([
      ['nyj', 1],
      ['buf', 2],
      ['sf', 3],
      ['lar', 4],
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
