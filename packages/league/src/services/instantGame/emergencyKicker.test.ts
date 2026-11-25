import type { Player } from '@endzone/database/schema/players';
import type { Team } from '@endzone/database/schema/teams';
import { resolveFieldGoal } from '@endzone/engine/playGenerator/specialTeams/fieldGoal';
import { resolvePAT } from '@endzone/engine/playGenerator/specialTeams/pat';
import { resolvePunt } from '@endzone/engine/playGenerator/specialTeams/punt';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { DownAndDistance, GameModifiers } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { buildTeamRoster } from './buildTeamRoster';

const team = {
  id: 'team-atl',
  name: 'Falcons',
  city: 'Atlanta',
  abbreviation: 'ATL',
  logoUrl: null,
  primaryColor: '#000000',
  secondaryColor: '#ffffff',
} as Team;

const players = [
  { id: 'qb', firstName: 'Q', lastName: 'B', position: 'QB', overallRating: 80 },
  { id: 'wr', firstName: 'W', lastName: 'R', position: 'WR', overallRating: 70 },
] as Player[];

const downAndDistance: DownAndDistance = {
  down: 4,
  distance: 10,
  lineOfScrimmage: 70,
  firstDownMarker: 80,
};
const modifiers: GameModifiers = {
  weather: { type: 'clear', temperature: 70 },
  homeFieldAdvantage: 0,
  teamMorale: { home: 50, away: 50 },
  crowdNoise: 50,
};

// A team that played week 1 with no active kicker crashed on its first kick: "Player not found: ".
describe('a roster with no kicker and no punter', () => {
  const roster = buildTeamRoster(team, players);

  it('kicks a field goal', () => {
    const outcome = resolveFieldGoal(createRandomGenerator(1), roster, downAndDistance, modifiers);

    expect(outcome.description).toContain('field goal');
  });

  it('kicks an extra point and punts', () => {
    expect(
      resolvePAT(createRandomGenerator(1), roster, createRandomGenerator(2)).description
    ).toContain('extra point');
    expect(resolvePunt(createRandomGenerator(1), roster).description).toContain('punts');
  });
});
