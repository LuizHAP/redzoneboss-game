import { describe, it, expect } from 'vitest';

import { teamIds } from './players';
import { generateTeamStats, seasonsData } from './seasons';

describe('generateTeamStats', () => {
  it('seeds the current season with an empty record for every team', () => {
    const currentSeason = seasonsData.find((season) => season.status !== 'completed');
    expect(currentSeason?.currentWeek).toBe(1);

    const stats = generateTeamStats(currentSeason!.id, false);

    expect(stats).toHaveLength(teamIds.length);
    for (const row of stats) {
      expect(row).toMatchObject({ wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 });
    }
  });
});
