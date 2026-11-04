import { describe, expect, it } from 'vitest';

import { findRealMarks } from './findRealMarks';
import { readRealMarks } from './readRealMarks';
import type { CheckedLeague, CheckedTeam } from './types';

import { stadiumsData } from '@/db/seeds/data/stadiums';
import { teamsData } from '@/db/seeds/data/teams';

const realMarks = readRealMarks();

const cleanTeam: CheckedTeam = {
  city: 'Testville',
  name: 'Testville',
  abbreviation: 'TSV',
  stadiumName: 'Quiet Meadow Field',
};

function league(overrides: Partial<CheckedLeague> = {}): CheckedLeague {
  return { teams: [cleanTeam], playerNames: ['Quillon Varnstrom'], ...overrides };
}

function withTeam(team: Partial<CheckedTeam>): CheckedLeague {
  return league({ teams: [{ ...cleanTeam, ...team }] });
}

describe('findRealMarks', () => {
  it('finds nothing in a league with no real mark', () => {
    expect(findRealMarks(league(), realMarks)).toEqual([]);
  });

  it('reports a real athlete, and a sound-alike spelling of one', () => {
    const marks = findRealMarks(
      league({ playerNames: ['Patrick Mahomes', 'Patrik Mahomez'] }),
      realMarks
    );

    expect(marks).toContainEqual({
      kind: 'athlete',
      demoValue: 'Patrick Mahomes',
      realValue: 'Patrick Mahomes',
    });
    expect(marks).toContainEqual(
      expect.objectContaining({ kind: 'athlete', demoValue: 'Patrik Mahomez' })
    );
  });

  it("reports a stadium named after a real stadium's distinctive word", () => {
    expect(findRealMarks(withTeam({ stadiumName: 'Arrowhead Field' }), realMarks)).toContainEqual({
      kind: 'stadium',
      demoValue: 'Arrowhead Field',
      realValue: 'Arrowhead',
    });
  });

  it('reports a real or former stadium name', () => {
    expect(findRealMarks(withTeam({ stadiumName: 'Candlestick Park' }), realMarks)).toContainEqual(
      expect.objectContaining({ kind: 'stadium', demoValue: 'Candlestick Park' })
    );
  });

  it('reports a real abbreviation', () => {
    expect(findRealMarks(withTeam({ abbreviation: 'KC' }), realMarks)).toContainEqual({
      kind: 'abbreviation',
      demoValue: 'KC',
      realValue: 'KC',
    });
  });

  it("reports a real team's name", () => {
    expect(findRealMarks(withTeam({ city: 'Green Bay Packers' }), realMarks)).toContainEqual({
      kind: 'teamName',
      demoValue: 'Green Bay Packers',
      realValue: 'Green Bay Packers',
    });
    expect(findRealMarks(withTeam({ name: 'packers' }), realMarks)).toContainEqual({
      kind: 'teamName',
      demoValue: 'packers',
      realValue: 'Packers',
    });
  });

  it('reports two players with the same name and two teams with the same abbreviation', () => {
    const marks = findRealMarks(
      league({
        teams: [cleanTeam, { ...cleanTeam, city: 'Otherton', name: 'Otherton' }],
        playerNames: ['Quillon Varnstrom', 'Quillon Varnstrom'],
      }),
      realMarks
    );

    expect(marks).toContainEqual({
      kind: 'duplicate',
      demoValue: 'Quillon Varnstrom',
      realValue: 'Quillon Varnstrom',
    });
    expect(marks).toContainEqual({ kind: 'duplicate', demoValue: 'TSV', realValue: 'TSV' });
  });

  it('reports the real league itself', () => {
    const stadiumNames = new Map(stadiumsData.map((stadium) => [stadium.id, stadium.name]));
    const realLeague: CheckedLeague = {
      teams: teamsData.map((team) => ({
        city: team.city,
        name: team.name,
        abbreviation: team.abbreviation,
        stadiumName: stadiumNames.get(team.stadiumId ?? '') ?? '',
      })),
      playerNames: [],
    };

    const marks = findRealMarks(realLeague, realMarks);
    const count = (kind: string) => marks.filter((mark) => mark.kind === kind).length;

    expect(count('teamName')).toBeGreaterThanOrEqual(32);
    expect(count('abbreviation')).toBe(32);
    expect(count('stadium')).toBeGreaterThanOrEqual(32);
  });
});
