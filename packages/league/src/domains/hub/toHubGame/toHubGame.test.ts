import { describe, it, expect } from 'vitest';

import { toHubGame } from './toHubGame';
import { toHubTeamSummary } from './toHubTeamSummary';
import type { HubGameRow, HubTeamRow, TeamRecord } from './types';

const packers: HubTeamRow = {
  id: 'team-gb',
  city: 'Green Bay',
  name: 'Packers',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: '/logos/gb.png',
};

const saints: HubTeamRow = {
  id: 'team-no',
  city: 'New Orleans',
  name: 'Saints',
  abbreviation: 'NO',
  primaryColor: '#D3BC8D',
  secondaryColor: '#101820',
  logoUrl: null,
};

const teamsById = new Map([
  [packers.id, packers],
  [saints.id, saints],
]);

const game: HubGameRow = {
  id: 'game-1',
  week: 7,
  status: 'completed',
  scheduledDate: '2026-10-18',
  homeTeamId: 'team-gb',
  awayTeamId: 'team-no',
  homeScore: 27,
  awayScore: 20,
  playoffRound: null,
};

describe('toHubTeamSummary', () => {
  it('keeps the identity of the team', () => {
    expect(toHubTeamSummary({ ...packers, stadiumId: 'stadium-gb' } as HubTeamRow)).toEqual(
      packers
    );
  });

  it('gives a null logo when the row has none', () => {
    expect(toHubTeamSummary({ ...saints, logoUrl: undefined } as never).logoUrl).toBeNull();
  });
});

describe('toHubGame', () => {
  it('builds both sides with their team, record and score', () => {
    const recordsById = new Map<string, TeamRecord>([
      ['team-gb', { wins: 4, losses: 3, ties: 0 }],
      ['team-no', { wins: 2, losses: 4, ties: 1 }],
    ]);

    expect(toHubGame(game, teamsById, recordsById)).toEqual({
      id: 'game-1',
      week: 7,
      status: 'completed',
      scheduledDate: '2026-10-18',
      home: { team: packers, record: { wins: 4, losses: 3, ties: 0 }, score: 27, seed: null },
      away: { team: saints, record: { wins: 2, losses: 4, ties: 1 }, score: 20, seed: null },
      playoffRound: null,
    });
  });

  it('shows the seeds of a playoff game only', () => {
    const recordsById = new Map<string, TeamRecord>([
      ['team-gb', { wins: 11, losses: 5, ties: 0, playoffSeed: 2 }],
      ['team-no', { wins: 9, losses: 7, ties: 0, playoffSeed: 7 }],
    ]);

    const regular = toHubGame(game, teamsById, recordsById);
    const playoff = toHubGame({ ...game, playoffRound: 'wild_card' }, teamsById, recordsById);

    expect([regular.home.seed, regular.away.seed]).toEqual([null, null]);
    expect([playoff.home.seed, playoff.away.seed, playoff.playoffRound]).toEqual([
      2,
      7,
      'wild_card',
    ]);
  });

  it('gives 0-0-0 to a team without a record', () => {
    const recordsById = new Map<string, TeamRecord>([['team-gb', { wins: 1, losses: 0, ties: 0 }]]);

    expect(toHubGame(game, teamsById, recordsById).away.record).toEqual({
      wins: 0,
      losses: 0,
      ties: 0,
    });
  });

  it('turns a null score into 0', () => {
    const hubGame = toHubGame({ ...game, homeScore: null, awayScore: null }, teamsById, new Map());

    expect([hubGame.home.score, hubGame.away.score]).toEqual([0, 0]);
  });
});
