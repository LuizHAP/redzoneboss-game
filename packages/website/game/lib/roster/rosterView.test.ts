import { describe, expect, it } from 'vitest';

import { defaultFilters } from './rosterFilterOptions';
import { filterRoster, groupByPosition } from './rosterView';
import type { Player } from './types';

function player(id: string, position: string, overallRating: number, lastName = id): Player {
  return {
    id,
    firstName: 'A',
    lastName,
    position,
    number: 1,
    age: 25,
    height: 72,
    weight: 200,
    college: '',
    experience: 2,
    overallRating,
    salary: 1000000,
    contractYears: 1,
    status: 'active',
    isStarter: false,
    depthChartPosition: null,
  };
}

describe('roster view', () => {
  const players = [
    player('k', 'K', 70),
    player('wr', 'WR', 80),
    player('qb2', 'QB', 75),
    player('qb1', 'QB', 90),
  ];

  it('groups by position in football order, keeping the sort inside each group', () => {
    const groups = groupByPosition(
      filterRoster(players, { ...defaultFilters, sortField: 'rating', sortDirection: 'asc' })
    );

    expect(groups.map((g) => g.position)).toEqual(['QB', 'WR', 'K']);
    expect(groups[0]!.players.map((p) => p.id)).toEqual(['qb1', 'qb2']);
  });

  it('filters by group, position and search', () => {
    expect(
      filterRoster(players, { ...defaultFilters, positionGroup: 'Special Teams' }).map((p) => p.id)
    ).toEqual(['k']);
    expect(filterRoster(players, { ...defaultFilters, position: 'WR' }).map((p) => p.id)).toEqual([
      'wr',
    ]);
    expect(filterRoster(players, { ...defaultFilters, search: 'qb1' }).map((p) => p.id)).toEqual([
      'qb1',
    ]);
  });
});
