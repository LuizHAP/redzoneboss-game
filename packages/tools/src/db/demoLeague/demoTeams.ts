import { CITY_ONLY_TEAMS } from '@endzone/shared/constants/cityOnlyTeams';

import type { DemoTeam } from './types';

const demoStadiums: Omit<DemoTeam, 'city' | 'abbreviation'>[] = [
  {
    id: 'team-buf',
    stadiumId: 'stadium-buf',
    stadiumName: 'Northshore Field',
  },
  {
    id: 'team-mia',
    stadiumId: 'stadium-mia',
    stadiumName: 'Bayfront Stadium',
  },
  {
    id: 'team-nep',
    stadiumId: 'stadium-nep',
    stadiumName: 'Colonial Field',
  },
  {
    id: 'team-nyj',
    stadiumId: 'stadium-nyj',
    stadiumName: 'Garden State Field',
  },
  {
    id: 'team-bal',
    stadiumId: 'stadium-bal',
    stadiumName: 'Harborview Field',
  },
  {
    id: 'team-cin',
    stadiumId: 'stadium-cin',
    stadiumName: 'Queen City Field',
  },
  {
    id: 'team-cle',
    stadiumId: 'stadium-cle',
    stadiumName: 'Forest City Field',
  },
  {
    id: 'team-pit',
    stadiumId: 'stadium-pit',
    stadiumName: 'Allegheny Field',
  },
  {
    id: 'team-hou',
    stadiumId: 'stadium-hou',
    stadiumName: 'Bayou City Dome',
  },
  {
    id: 'team-ind',
    stadiumId: 'stadium-ind',
    stadiumName: 'Crossroads Dome',
  },
  {
    id: 'team-jax',
    stadiumId: 'stadium-jax',
    stadiumName: 'First Coast Field',
  },
  {
    id: 'team-ten',
    stadiumId: 'stadium-ten',
    stadiumName: 'Cumberland Field',
  },
  {
    id: 'team-den',
    stadiumId: 'stadium-den',
    stadiumName: 'Front Range Field',
  },
  {
    id: 'team-kc',
    stadiumId: 'stadium-kc',
    stadiumName: 'Heartland Field',
  },
  {
    id: 'team-lv',
    stadiumId: 'stadium-lv',
    stadiumName: 'Silver State Dome',
  },
  {
    id: 'team-lac',
    stadiumId: 'stadium-lac',
    stadiumName: 'Coastline Stadium',
    stadiumCity: 'Anaheim',
  },
  {
    id: 'team-dal',
    stadiumId: 'stadium-dal',
    stadiumName: 'Trinity Field',
  },
  {
    id: 'team-nyg',
    stadiumId: 'stadium-nyg',
    stadiumName: 'Hudson Field',
  },
  {
    id: 'team-phi',
    stadiumId: 'stadium-phi',
    stadiumName: 'Schuylkill Field',
  },
  {
    id: 'team-was',
    stadiumId: 'stadium-was',
    stadiumName: 'Potomac Field',
  },
  {
    id: 'team-chi',
    stadiumId: 'stadium-chi',
    stadiumName: 'Lakeside Field',
  },
  {
    id: 'team-det',
    stadiumId: 'stadium-det',
    stadiumName: 'Motor City Dome',
  },
  {
    id: 'team-gb',
    stadiumId: 'stadium-gb',
    stadiumName: 'Fox River Field',
  },
  {
    id: 'team-min',
    stadiumId: 'stadium-min',
    stadiumName: 'North Star Dome',
  },
  {
    id: 'team-atl',
    stadiumId: 'stadium-atl',
    stadiumName: 'Peachtree Dome',
  },
  {
    id: 'team-car',
    stadiumId: 'stadium-car',
    stadiumName: 'Piedmont Field',
  },
  {
    id: 'team-no',
    stadiumId: 'stadium-no',
    stadiumName: 'Crescent City Dome',
  },
  {
    id: 'team-tb',
    stadiumId: 'stadium-tb',
    stadiumName: 'Suncoast Field',
  },
  {
    id: 'team-ari',
    stadiumId: 'stadium-ari',
    stadiumName: 'Sonoran Dome',
  },
  {
    id: 'team-lar',
    stadiumId: 'stadium-lar',
    stadiumName: 'Sunset Field',
  },
  {
    id: 'team-sf',
    stadiumId: 'stadium-sf',
    stadiumName: 'Presidio Field',
  },
  {
    id: 'team-sea',
    stadiumId: 'stadium-sea',
    stadiumName: 'Cascade Field',
  },
];

export const demoTeams: DemoTeam[] = demoStadiums.map((team) => ({
  ...team,
  ...CITY_ONLY_TEAMS[team.id]!,
}));
