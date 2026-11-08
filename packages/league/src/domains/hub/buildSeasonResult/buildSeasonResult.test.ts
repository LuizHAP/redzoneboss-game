import type { HubGame } from '@endzone/shared/types/hub';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { describe, expect, it } from 'vitest';

import { buildSeasonResult } from './buildSeasonResult';
import type { TeamStatsRow } from '../buildHubSnapshot/types';
import { toHubGame } from '../toHubGame/toHubGame';
import type { HubLeagueTeam } from '../toHubGame/types';

const DIVISIONS = ['North', 'South', 'East', 'West'] as const;
const teams: HubLeagueTeam[] = (['NFC', 'AFC'] as const).flatMap((conference) =>
  DIVISIONS.flatMap((division) =>
    [1, 2].map((n) => ({
      id: `${conference}-${division}-${n}`,
      city: division,
      name: `${conference} ${division} ${n}`,
      abbreviation: `${conference[0]}${division[0]}${n}`,
      primaryColor: '#000000',
      secondaryColor: '#ffffff',
      logoUrl: null,
      conference,
      division,
    }))
  )
);
const teamsById = new Map(teams.map((team) => [team.id, team]));

function stats(overrides: Record<string, Partial<TeamStatsRow>>): TeamStatsRow[] {
  return teams.map((team) => ({
    teamId: team.id,
    wins: 9,
    losses: 8,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    divisionRank: team.id.endsWith('-1') ? 1 : 2,
    playoffSeed: null,
    playoffFinish: null,
    ...overrides[team.id],
  }));
}

function game(
  week: number,
  round: PlayoffRound,
  home: string,
  away: string,
  score: [number, number]
): HubGame {
  return toHubGame(
    {
      id: `${round}-${home}`,
      week,
      status: 'completed',
      scheduledDate: '2027-01-10',
      homeTeamId: home,
      awayTeamId: away,
      homeScore: score[0],
      awayScore: score[1],
      playoffRound: round,
    },
    teamsById,
    new Map(),
    { date: '2027-01-10', time: '6:30 PM' }
  );
}

const superBowl = game(21, 'super_bowl', 'AFC-West-1', 'NFC-North-1', [27, 24]);
const games = [
  game(18, 'wild_card', 'NFC-North-1', 'NFC-East-2', [31, 17]),
  superBowl,
  game(19, 'divisional', 'NFC-North-1', 'NFC-South-1', [24, 20]),
];
const teamStats = stats({
  'AFC-West-1': { playoffSeed: 1, playoffFinish: 'champion' },
  'NFC-North-1': { playoffSeed: 2, playoffFinish: 'super_bowl' },
});

describe('buildSeasonResult', () => {
  it('records the champion, the Super Bowl, both conference champions and the division winners', () => {
    const result = buildSeasonResult({
      teamId: 'NFC-North-1',
      year: 2026,
      games,
      teamsById,
      teamStats,
    })!;

    expect(result.champion.id).toBe('AFC-West-1');
    expect(result.superBowl).toBe(superBowl);
    expect(result.conferenceChampions.map((t) => t.id)).toEqual(['AFC-West-1', 'NFC-North-1']);
    expect(result.divisionWinners).toHaveLength(8);
    expect(result.divisionWinners[0]).toMatchObject({ conference: 'AFC', division: 'East' });
    expect(result.nextYear).toBe(2027);
  });

  it("follows the player's team through its playoff run, Wild Card first", () => {
    const result = buildSeasonResult({
      teamId: 'NFC-North-1',
      year: 2026,
      games,
      teamsById,
      teamStats,
    })!;

    expect(result.teamFinish).toBe('super_bowl');
    expect(result.teamSeed).toBe(2);
    expect(result.teamRun.map((g) => g.playoffRound)).toEqual([
      'wild_card',
      'divisional',
      'super_bowl',
    ]);
  });

  it('says a team missed the playoffs, with no run', () => {
    const result = buildSeasonResult({
      teamId: 'NFC-West-2',
      year: 2026,
      games,
      teamsById,
      teamStats,
    })!;

    expect(result.teamFinish).toBe('missed');
    expect(result.teamRun).toEqual([]);
  });
});
