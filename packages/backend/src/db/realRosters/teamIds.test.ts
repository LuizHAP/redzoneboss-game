import { describe, expect, it } from 'vitest';

import { gameTeamId } from './teamIds';

import { teamsData } from '@/db/seeds/data/teams';

const SOURCE_CODES = [
  'ARI',
  'ATL',
  'BAL',
  'BUF',
  'CAR',
  'CHI',
  'CIN',
  'CLE',
  'DAL',
  'DEN',
  'DET',
  'GB',
  'HOU',
  'IND',
  'JAX',
  'KC',
  'LA',
  'LAC',
  'LV',
  'MIA',
  'MIN',
  'NE',
  'NO',
  'NYG',
  'NYJ',
  'PHI',
  'PIT',
  'SEA',
  'SF',
  'TB',
  'TEN',
  'WAS',
];

describe('gameTeamId', () => {
  it('maps every source code onto one of the 32 game teams', () => {
    const ids = SOURCE_CODES.map(gameTeamId);

    expect(new Set(ids)).toEqual(new Set(teamsData.map((team) => team.id)));
  });

  it('maps the two codes that differ from the game ids', () => {
    expect([gameTeamId('LA'), gameTeamId('NE')]).toEqual(['team-lar', 'team-nep']);
  });

  it('stops on a code it does not know', () => {
    expect(() => gameTeamId('OAK')).toThrow('Unknown team code: OAK');
  });
});
