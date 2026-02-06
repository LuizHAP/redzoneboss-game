/**
 * Mock Data Test Utilities
 *
 * Helper functions to create mock data for tests.
 */

import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';
import type { QBAttributes, KickerAttributes, PunterAttributes } from '@endzone/shared/types/simulation';

/**
 * Creates a mock team roster for testing special teams plays
 */
export function createMockTeam(overallRating: number = 75): SimulationTeamRoster {
  const createPlayer = (
    id: string,
    position: string,
    firstName: string,
    lastName: string,
    attributes?: SimulationTeamRoster['players'][0]['attributes']
  ): SimulationTeamRoster['players'][0] => {
    const rating = overallRating;

    return {
      id,
      firstName,
      lastName,
      position: position as SimulationTeamRoster['players'][0]['position'],
      overallRating: rating,
      attributes: attributes || {
        type: 'QB',
        attributes: {
          armStrength: rating,
          accuracy: rating,
          vision: rating,
          composure: rating,
          scrambling: rating,
          decisionMaking: rating,
        } as QBAttributes,
      },
      jerseyNumber: parseInt(id.replace(/\D/g, '')) || 0,
      height: 72,
      weight: 200,
      age: 25,
      college: 'Mock College',
      draftYear: 2020,
      draftRound: 1,
      draftPick: 1,
      contractYearsRemaining: 3,
      salary: 1000000,
    };
  };

  const teamId = 'mock-team';
  const players: SimulationTeamRoster['players'] = [
    createPlayer('qb1', 'QB', 'Mock', 'Quarterback'),
    createPlayer('rb1', 'RB', 'Mock', 'RunningBack'),
    createPlayer('wr1', 'WR', 'Mock', 'WideReceiver'),
    createPlayer('te1', 'TE', 'Mock', 'TightEnd'),
    createPlayer('lt1', 'LT', 'Mock', 'LeftTackle'),
    createPlayer('lg1', 'LG', 'Mock', 'LeftGuard'),
    createPlayer('c1', 'C', 'Mock', 'Center'),
    createPlayer('rg1', 'RG', 'Mock', 'RightGuard'),
    createPlayer('rt1', 'RT', 'Mock', 'RightTackle'),
    createPlayer('de1', 'DE', 'Mock', 'DefensiveEnd'),
    createPlayer('dt1', 'DT', 'Mock', 'DefensiveTackle'),
    createPlayer('mlb1', 'MLB', 'Mock', 'MiddleLinebacker'),
    createPlayer('cb1', 'CB', 'Mock', 'Cornerback'),
    createPlayer('fs1', 'FS', 'Mock', 'FreeSafety'),
    createPlayer('k1', 'K', 'Mock', 'Kicker', {
      type: 'K',
      attributes: {
        kickPower: overallRating,
        accuracy: overallRating,
        clutch: overallRating,
      } as KickerAttributes,
    }),
    createPlayer('p1', 'P', 'Mock', 'Punter', {
      type: 'P',
      attributes: {
        kickPower: overallRating,
        accuracy: overallRating,
        hangTime: overallRating,
      } as PunterAttributes,
    }),
  ];

  return {
    teamId,
    teamName: 'Mock Team',
    teamAbbreviation: 'MCK',
    teamPrimaryColor: '#FF0000',
    teamSecondaryColor: '#0000FF',
    teamLogoUrl: undefined,
    players,
    starters: {
      offense: {
        qb: 'qb1',
        rb1: 'rb1',
        rb2: 'rb1',
        wr1: 'wr1',
        wr2: 'wr1',
        wr3: 'wr1',
        te: 'te1',
        lt: 'lt1',
        lg: 'lg1',
        c: 'c1',
        rg: 'rg1',
        rt: 'rt1',
      },
      defense: {
        de1: 'de1',
        de2: 'de1',
        dt1: 'dt1',
        dt2: 'dt1',
        mlb: 'mlb1',
        olb1: 'mlb1',
        olb2: 'mlb1',
        cb1: 'cb1',
        cb2: 'cb1',
        fs: 'fs1',
        ss: 'fs1',
      },
      specialTeams: {
        k: 'k1',
        p: 'p1',
        ls: 'mlb1',
        h: 'p1',
        ko: 'k1',
        pr: 'wr1',
        kr: 'wr1',
      },
    },
  };
}
