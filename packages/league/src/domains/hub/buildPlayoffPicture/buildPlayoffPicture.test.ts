import { describe, expect, it } from 'vitest';

import { buildPlayoffPicture } from './buildPlayoffPicture';
import type { TeamStatsRow } from '../buildHubSnapshot/types';
import type { HubLeagueTeam } from '../toHubGame/types';

const conferences = ['AFC', 'NFC'] as const;
const teams: HubLeagueTeam[] = conferences.flatMap((conference) =>
  Array.from({ length: 8 }, (_, i) => ({
    id: `${conference}-${i}`,
    city: `${conference} City ${i}`,
    name: `Team ${i}`,
    abbreviation: `${conference[0]}${i}`,
    primaryColor: '#000000',
    secondaryColor: '#ffffff',
    logoUrl: null,
    conference,
    division: (['North', 'South', 'East', 'West'] as const)[i % 4]!,
  }))
);

function stats(
  seedOf: (team: HubLeagueTeam) => number | null,
  finishOf = () => null
): TeamStatsRow[] {
  return teams.map((team) => ({
    teamId: team.id,
    wins: 10,
    losses: 7,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    playoffSeed: seedOf(team),
    playoffFinish: finishOf(),
  }));
}

const seedOf = (team: HubLeagueTeam) => {
  const index = Number(team.id.split('-')[1]);
  return index < 7 ? 7 - index : null;
};

describe('buildPlayoffPicture', () => {
  it('lists 7 seeds per conference in order, with records and finishes', () => {
    const picture = buildPlayoffPicture({
      teamId: 'NFC-5',
      round: 'wild_card',
      teamsById: new Map(teams.map((t) => [t.id, t])),
      teamStats: stats(seedOf),
    });

    expect(picture.round).toBe('wild_card');
    for (const conference of conferences) {
      expect(picture.seeds[conference].map((row) => row.seed)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(picture.seeds[conference][0]!.team.id).toBe(`${conference}-6`);
      expect(picture.seeds[conference][0]).toMatchObject({ wins: 10, losses: 7, finish: null });
    }
    expect(picture.teamSeed).toBe(2);
    expect(picture.teamFinish).toBeNull();
  });

  it('gives no seed to a team that missed the playoffs', () => {
    const picture = buildPlayoffPicture({
      teamId: 'AFC-7',
      round: 'divisional',
      teamsById: new Map(teams.map((t) => [t.id, t])),
      teamStats: stats(seedOf),
    });

    expect(picture.teamSeed).toBeNull();
  });
});
