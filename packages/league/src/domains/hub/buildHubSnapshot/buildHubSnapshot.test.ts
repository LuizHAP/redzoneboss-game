import { describe, it, expect } from 'vitest';

import { buildHubSnapshot } from './buildHubSnapshot';
import type { HubPlayer, HubSnapshotInput } from './types';
import type { HubGameRow, HubLeagueTeam } from '../toHubGame/types';

function teamRow(abbreviation: string): HubLeagueTeam {
  return {
    id: `team-${abbreviation.toLowerCase()}`,
    city: abbreviation,
    name: abbreviation,
    abbreviation,
    primaryColor: '#000000',
    secondaryColor: '#FFFFFF',
    logoUrl: null,
    conference: 'NFC',
    division: 'North',
  };
}

const TEAMS = ['GB', 'CHI', 'DET', 'MIN', 'NO', 'ATL', 'DAL', 'SF'].map(teamRow);
const teamsById = new Map(TEAMS.map((t) => [t.id, t]));

let gameCount = 0;
function gameRow(
  week: number,
  home: string,
  away: string,
  status: HubGameRow['status'] = 'scheduled',
  scheduledDate = '2026-10-18'
): HubGameRow {
  gameCount += 1;
  return {
    id: `game-${gameCount}`,
    week,
    status,
    scheduledDate,
    homeTeamId: `team-${home.toLowerCase()}`,
    awayTeamId: `team-${away.toLowerCase()}`,
    homeScore: status === 'completed' ? 24 : 0,
    awayScore: status === 'completed' ? 17 : 0,
    playoffRound: null,
  };
}

function players(rating: number): HubPlayer[] {
  return [
    {
      id: `qb-${rating}`,
      firstName: 'Q',
      lastName: 'B',
      position: 'QB',
      number: 12,
      overallRating: rating,
      salary: 10,
      isStarter: true,
    },
  ];
}

function input(overrides: Partial<HubSnapshotInput> = {}): HubSnapshotInput {
  return {
    team: {
      ...teamRow('GB'),
      conference: 'NFC',
      division: 'North',
      stadium: { name: 'Lambeau Field', capacity: 81441 },
    },
    season: { id: 'season-2026', year: 2026, status: 'regular', totalWeeks: 18, currentWeek: 1 },
    teamsById,
    seasonGames: [],
    teamStats: [],
    divisionStandings: [],
    players: players(80),
    opponentPlayers: players(60),
    salaryCap: 255_400_000,
    salaryFloor: 229_900_000,
    ...overrides,
  };
}

describe('buildHubSnapshot', () => {
  it('carries the market block it is given, and a closed one counting the roster without it', () => {
    const market = { window: 'open' as const, space: 5, freeAgentCount: 9 };
    expect(buildHubSnapshot(input({ market })).market).toEqual(market);
    expect(buildHubSnapshot(input()).market).toEqual({
      window: 'closed',
      space: 255_400_000 - 10,
      freeAgentCount: 0,
    });
  });

  it("takes the current week from every game of the season, not only the team's", () => {
    const seasonGames = [gameRow(7, 'GB', 'CHI', 'completed'), gameRow(7, 'DET', 'MIN')];

    const snapshot = buildHubSnapshot(input({ seasonGames }));

    expect(snapshot.season).toEqual({
      id: 'season-2026',
      year: 2026,
      status: 'regular',
      totalWeeks: 18,
      currentWeek: 7,
    });
    expect(snapshot.weekCard?.state).toBe('weekDone');
  });

  it("reads the record from the team's stats row and the position from the division", () => {
    const stat = (teamId: string, wins: number) => ({
      teamId,
      wins,
      losses: 6 - wins,
      ties: 0,
      pointsFor: 100,
      pointsAgainst: 100,
    });
    const teamStats = [stat('team-gb', 3), stat('team-det', 4)];
    const divisionStandings = ['DET', 'GB', 'MIN', 'CHI'].map((abbr, i) => ({
      team: teamRow(abbr),
      ...stat(`team-${abbr.toLowerCase()}`, 4 - i),
    }));

    const snapshot = buildHubSnapshot(input({ teamStats, divisionStandings }));

    expect(snapshot.record).toEqual({
      wins: 3,
      losses: 3,
      ties: 0,
      pointsFor: 100,
      pointsAgainst: 100,
      divisionPosition: 2,
    });
    expect(snapshot.division.map((r) => r.team.abbreviation)).toEqual(['DET', 'GB', 'MIN', 'CHI']);
  });

  it('gives a zero record when the team has no stats row', () => {
    expect(buildHubSnapshot(input()).record).toEqual({
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      divisionPosition: null,
    });
  });

  it('lists every game of the current week by date, then home abbreviation', () => {
    const seasonGames = [
      gameRow(7, 'NO', 'ATL', 'scheduled', '2026-10-19'),
      gameRow(7, 'SF', 'DAL', 'scheduled', '2026-10-18'),
      gameRow(7, 'GB', 'CHI', 'scheduled', '2026-10-18'),
      gameRow(8, 'DET', 'MIN', 'scheduled', '2026-10-25'),
    ];

    const snapshot = buildHubSnapshot(input({ seasonGames }));

    expect(snapshot.weekGames.map((g) => g.home.team.abbreviation)).toEqual(['GB', 'SF', 'NO']);
  });

  it("keeps the team's last 5 completed games, newest first", () => {
    const seasonGames = [1, 2, 3, 4, 5, 6].map((week) => gameRow(week, 'GB', 'CHI', 'completed'));
    seasonGames.push(gameRow(7, 'DET', 'MIN', 'completed'), gameRow(8, 'GB', 'CHI'));

    const snapshot = buildHubSnapshot(input({ seasonGames }));

    expect(snapshot.results.map((g) => g.week)).toEqual([6, 5, 4, 3, 2]);
  });

  it("keeps the team's next 5 unfinished games, by week", () => {
    const seasonGames = [9, 7, 12, 8, 11, 10].map((week) => gameRow(week, 'CHI', 'GB'));
    seasonGames.push(gameRow(6, 'GB', 'MIN', 'completed'), gameRow(7, 'DET', 'NO'));

    const snapshot = buildHubSnapshot(input({ seasonGames }));

    expect(snapshot.upcoming.map((g) => g.week)).toEqual([7, 8, 9, 10, 11]);
  });

  it("gives both strengths on game day, with the team's own on its side", () => {
    const home = buildHubSnapshot(input({ seasonGames: [gameRow(7, 'GB', 'CHI')] }));
    const away = buildHubSnapshot(input({ seasonGames: [gameRow(7, 'CHI', 'GB')] }));

    expect(home.weekCard).toMatchObject({ state: 'gameDay', strength: { home: 80, away: 60 } });
    expect(away.weekCard).toMatchObject({ state: 'gameDay', strength: { home: 60, away: 80 } });
  });

  it('summarizes the roster against the cap', () => {
    expect(buildHubSnapshot(input()).roster).toMatchObject({
      count: 1,
      averageOverall: 80,
      payroll: 10,
      salaryCap: 255_400_000,
    });
  });

  it('gives null season and card, empty lists and a zero record with no season', () => {
    const snapshot = buildHubSnapshot(
      input({ season: null, seasonGames: [gameRow(7, 'GB', 'CHI', 'completed')] })
    );

    expect(snapshot).toMatchObject({
      season: null,
      weekCard: null,
      weekGames: [],
      results: [],
      upcoming: [],
      division: [],
      record: { wins: 0, losses: 0, ties: 0, divisionPosition: null },
    });
    expect(snapshot.team.abbreviation).toBe('GB');
  });

  it('recaps the week asked for and no week when none is asked', () => {
    const seasonGames = [
      gameRow(7, 'GB', 'CHI', 'completed'),
      gameRow(7, 'DET', 'MIN', 'completed'),
      gameRow(8, 'GB', 'DET'),
    ];

    expect(buildHubSnapshot(input({ seasonGames })).recap).toBeNull();
    expect(buildHubSnapshot(input({ seasonGames, recapWeek: 7 })).recap).toMatchObject({
      week: 7,
      teamGame: { home: { team: { abbreviation: 'GB' }, score: 24 }, away: { score: 17 } },
      games: [{ home: { team: { abbreviation: 'DET' } } }],
    });
    expect(buildHubSnapshot(input({ seasonGames, recapWeek: 8 })).recap).toBeNull();
  });

  it('carries the news and the recap highlights it is given, and none without them', () => {
    const seasonGames = [gameRow(7, 'GB', 'CHI', 'completed'), gameRow(8, 'GB', 'DET')];
    const item = {
      id: 'n1',
      week: 7,
      type: 'result' as const,
      importance: 3 as const,
      title: 'GB crush CHI 45-10',
      body: 'Body',
      teamIds: ['team-gb', 'team-chi'],
      playerIds: [],
      yours: true,
      teams: [],
    };

    expect(buildHubSnapshot(input({ seasonGames })).news).toEqual([]);
    const snapshot = buildHubSnapshot(
      input({ seasonGames, recapWeek: 7, news: [item], recapHighlights: [item] })
    );
    expect(snapshot.news).toEqual([item]);
    expect(snapshot.recap?.highlights).toEqual([item]);
    expect(buildHubSnapshot(input({ seasonGames, recapWeek: 7 })).recap?.highlights).toEqual([]);
  });

  it('reads why the team sat out a playoff round from its seed and finish', () => {
    const wildCard = {
      ...gameRow(19, 'DET', 'MIN', 'completed'),
      playoffRound: 'wild_card' as const,
    };
    const divisional = { ...gameRow(20, 'GB', 'DET'), playoffRound: 'divisional' as const };
    const playoffs: Partial<HubSnapshotInput> = {
      season: {
        id: 'season-2026',
        year: 2026,
        status: 'playoffs',
        totalWeeks: 18,
        currentWeek: 20,
      },
      seasonGames: [wildCard, divisional],
      recapWeek: 19,
    };
    const seeded = (playoffSeed: number | null) => [
      {
        teamId: 'team-gb',
        wins: 13,
        losses: 4,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        playoffSeed,
      },
    ];

    expect(buildHubSnapshot(input({ ...playoffs, teamStats: seeded(1) })).recap).toMatchObject({
      playoffRound: 'wild_card',
      teamGame: null,
      offReason: 'firstRoundBye',
    });
    expect(buildHubSnapshot(input({ ...playoffs, teamStats: seeded(null) })).recap).toMatchObject({
      offReason: 'outOfPlayoffs',
    });
  });
});
