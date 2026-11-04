import { describe, expect, it } from 'vitest';

import { buildPlayerRow } from './buildPlayerRow';
import type { RatedPlayer } from './types';

const SOURCE_DATE = new Date('2026-10-12T16:41:36Z');
const MEDIANS = new Map([['QB', { height: 75, weight: 220 }]]);

const rated = (source: Record<string, string>): RatedPlayer => ({
  id: '00-0023459',
  teamId: 'team-pit',
  status: 'active',
  position: 'QB',
  depthRank: 1,
  overallRating: 84,
  isStarter: true,
  depthChartPosition: 1,
  source: {
    first_name: 'Aaron',
    football_name: 'Aaron',
    last_name: 'Rodgers',
    birth_date: '1983-12-02',
    jersey_number: '8',
    height: '74',
    weight: '225',
    college: 'California; Butte College',
    years_exp: '21',
    ...source,
  },
});

const build = (source: Record<string, string> = {}) =>
  buildPlayerRow(rated(source), { salary: 13_650_000, contractYears: 1 }, SOURCE_DATE, MEDIANS);

describe('buildPlayerRow', () => {
  it('writes the source fields in the players table’s terms', () => {
    expect(build()).toEqual({
      id: '00-0023459',
      firstName: 'Aaron',
      lastName: 'Rodgers',
      position: 'QB',
      teamId: 'team-pit',
      number: 8,
      age: 42,
      height: 74,
      weight: 225,
      college: 'California',
      photoUrl: null,
      experience: 21,
      overallRating: 84,
      salary: 13_650_000,
      contractYears: 1,
      status: 'active',
      isStarter: true,
      depthChartPosition: 1,
    });
  });

  it('calls a player by the name he goes by', () => {
    const named = (source: Record<string, string>) => {
      const row = build(source);
      return `${row.firstName}|${row.lastName}`;
    };

    expect(named({ first_name: 'Ahmad', full_name: 'Sauce Gardner', last_name: 'Gardner' })).toBe(
      'Sauce|Gardner'
    );
    expect(
      named({ first_name: 'Sebastian', full_name: 'Sebastian Joseph-Day', last_name: 'Joseph' })
    ).toBe('Sebastian|Joseph-Day');
    expect(
      named({ first_name: 'Derek', full_name: 'Derek Stingley Jr.', last_name: 'Stingley' })
    ).toBe('Derek|Stingley Jr.');
    expect(named({ first_name: 'Rayne', football_name: 'Dak', full_name: '' })).toBe('Dak|Rodgers');
  });

  it('counts age in whole years on the source date', () => {
    expect(build({ birth_date: '2004-10-13' }).age).toBe(21);
    expect(build({ birth_date: '2004-10-12' }).age).toBe(22);
  });

  it('fills missing values with neutral ones', () => {
    expect(
      build({
        birth_date: '',
        jersey_number: '',
        height: '',
        weight: '',
        college: '',
        years_exp: '',
      })
    ).toMatchObject({
      age: 22,
      number: 0,
      height: 75,
      weight: 220,
      college: 'None',
      experience: 0,
    });
  });

  it('keeps the photo link the roster file gives, and none when it gives none', () => {
    const link = 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123';

    expect(build({ headshot_url: link }).photoUrl).toBe(link);
    expect(build({ headshot_url: '' }).photoUrl).toBeNull();
    expect(build().photoUrl).toBeNull();
  });
});
