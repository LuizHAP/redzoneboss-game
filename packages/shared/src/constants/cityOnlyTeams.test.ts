import { describe, expect, it } from 'vitest';

import { CITY_ONLY_TEAMS } from './cityOnlyTeams';

describe('city-only teams', () => {
  it('maps the 32 team ids', () => {
    const ids = Object.keys(CITY_ONLY_TEAMS);

    expect(ids).toHaveLength(32);
    for (const id of ids) {
      expect(id).toMatch(/^team-[a-z]+$/);
    }
  });

  it('gives every team a unique three-capital abbreviation', () => {
    const abbreviations = Object.values(CITY_ONLY_TEAMS).map((team) => team.abbreviation);

    for (const abbreviation of abbreviations) {
      expect(abbreviation).toMatch(/^[A-Z]{3}$/);
    }
    expect(new Set(abbreviations).size).toBe(32);
  });

  it('splits the two cities that hold two franchises', () => {
    expect(CITY_ONLY_TEAMS['team-nyg']).toEqual({ city: 'New York', abbreviation: 'NYC' });
    expect(CITY_ONLY_TEAMS['team-nyj']).toEqual({ city: 'New Jersey', abbreviation: 'NJE' });
    expect(CITY_ONLY_TEAMS['team-lar']).toEqual({ city: 'Los Angeles', abbreviation: 'LAX' });
    expect(CITY_ONLY_TEAMS['team-lac']).toEqual({ city: 'Orange County', abbreviation: 'ORA' });
  });
});
