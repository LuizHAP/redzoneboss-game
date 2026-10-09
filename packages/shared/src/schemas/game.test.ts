import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  createGameSchema,
  createPlaySchema,
  createSeasonSchema,
  createTeamGameStatsSchema,
  gameSchema,
  gameSummarySchema,
  playSchema,
  seasonSchema,
  teamGameStatsSchema,
  updateGameSchema,
  updatePlaySchema,
  updateSeasonSchema,
  updateTeamGameStatsSchema,
} from './game';

const MISSING = Symbol('missing');

type Expected = 'accepted' | 'rejected' | string[];
type FieldCase = [field: string, value: unknown, expected: Expected];

function withField(base: Record<string, unknown>, field: string, value: unknown) {
  const { [field]: _replaced, ...rest } = base;
  return value === MISSING ? rest : { ...rest, [field]: value };
}

function messagesAt(schema: z.ZodType, input: unknown, path: string): string[] {
  const issues = schema.safeParse(input).error?.issues ?? [];
  return issues.filter((issue) => issue.path.join('.') === path).map((issue) => issue.message);
}

function checkField(schema: z.ZodType, base: Record<string, unknown>, fieldCase: FieldCase) {
  const [field, value, expected] = fieldCase;
  const input = withField(base, field, value);
  if (expected === 'accepted') {
    expect(schema.parse(input)).toEqual(input);
  } else if (expected === 'rejected') {
    expect(messagesAt(schema, input, field)).not.toEqual([]);
  } else {
    expect(messagesAt(schema, input, field)).toEqual(expected);
  }
}

const season = {
  id: 'season-2026',
  year: 2026,
  name: '2026 Season',
  status: 'regular',
  startDate: '2026-09-10T00:00:00Z',
  endDate: '2027-01-10T00:00:00Z',
  currentWeek: 5,
  totalWeeks: 18,
};

const game = {
  id: 'game-1',
  homeTeamId: 'team-buf',
  awayTeamId: 'team-kc',
  stadiumId: 'stadium-1',
  seasonId: 'season-2026',
  scheduledDate: '2026-09-13T17:00:00Z',
  week: 1,
  status: 'scheduled',
  homeScore: 0,
  awayScore: 0,
  quarter: 0,
  timeRemaining: '15:00',
  possession: null,
};

const play = {
  id: 'play-1',
  gameId: 'game-1',
  quarter: 1,
  time: '14:55',
  down: 1,
  distance: 10,
  yardLine: 25,
  playType: 'pass',
  result: 'complete',
  yardsGained: 12,
  playerId: 'player-1',
  description: 'Allen to Diggs for 12',
  teamId: 'team-buf',
  isScoring: false,
};

const teamGameStats = {
  id: 'tgs-1',
  gameId: 'game-1',
  teamId: 'team-buf',
  totalYards: 400,
  passingYards: 280,
  rushingYards: 120,
  turnovers: 1,
  timeOfPossession: '31:20',
  firstDowns: 22,
  thirdDownConversions: 6,
  thirdDownAttempts: 12,
  penalties: 5,
  penaltyYards: 45,
};

const defaultedTeamGameStats = [
  'totalYards',
  'passingYards',
  'rushingYards',
  'turnovers',
  'firstDowns',
  'thirdDownConversions',
  'thirdDownAttempts',
  'penalties',
  'penaltyYards',
];

const zeroTeamGameStats = {
  id: 'tgs-1',
  gameId: 'game-1',
  teamId: 'team-buf',
  ...Object.fromEntries(defaultedTeamGameStats.map((stat) => [stat, 0])),
};

const seasonStatusMessage = ['Invalid season status'];
const startDateMessage = ['Start date must be a valid ISO date string'];
const endDateMessage = ['End date must be a valid ISO date string'];
const gameStatusMessage = ['Invalid game status'];
const playTypeMessage = ['Invalid play type'];
const timeMessage = ['Time must be in MM:SS format'];
const sameTeamsMessage = ['Home team and away team cannot be the same'];
const currentWeekMessage = 'Current week cannot exceed total weeks';
const datesMessage = 'Start date must be before end date';
const thirdDownMessage = 'Third down conversions cannot exceed third down attempts';
const totalYardsMessage = 'Total yards must equal passing yards plus rushing yards';

const seasonCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', 7, 'rejected'],
  ['id', '', ['Season ID is required']],
  ['year', MISSING, 'rejected'],
  ['year', null, 'rejected'],
  ['year', '2026', 'rejected'],
  ['year', 1919, ['Year must be 1920 or later']],
  ['year', 1920, 'accepted'],
  ['year', 2100, 'accepted'],
  ['year', 2101, ['Year cannot exceed 2100']],
  ['year', 2026.5, 'rejected'],
  ['name', MISSING, 'rejected'],
  ['name', null, 'rejected'],
  ['name', '', ['Season name is required']],
  ['name', 'a'.repeat(100), 'accepted'],
  ['name', 'a'.repeat(101), ['Season name must be 100 characters or less']],
  ['status', MISSING, seasonStatusMessage],
  ['status', null, seasonStatusMessage],
  ['status', 1, seasonStatusMessage],
  ['status', 'Regular', seasonStatusMessage],
  ['status', 'offseason', seasonStatusMessage],
  ['status', 'upcoming', 'accepted'],
  ['status', 'preseason', 'accepted'],
  ['status', 'playoffs', 'accepted'],
  ['status', 'completed', 'accepted'],
  ['startDate', MISSING, 'accepted'],
  ['startDate', null, 'accepted'],
  ['startDate', 20260910, 'rejected'],
  ['startDate', '', startDateMessage],
  ['startDate', '2026-09-10', startDateMessage],
  ['startDate', 'September 10, 2026', startDateMessage],
  ['startDate', '2026-09-10T00:00:00+02:00', startDateMessage],
  ['startDate', '2026-09-10T00:00:00.123Z', 'accepted'],
  ['endDate', MISSING, 'accepted'],
  ['endDate', null, 'accepted'],
  ['endDate', '', endDateMessage],
  ['endDate', '2027-01-10', endDateMessage],
  ['endDate', '2027-01-10T12:30:00Z', 'accepted'],
  ['currentWeek', MISSING, 'rejected'],
  ['currentWeek', null, 'rejected'],
  ['currentWeek', -1, ['Current week cannot be negative']],
  ['currentWeek', 0, 'accepted'],
  ['currentWeek', 23, ['Current week cannot exceed 22']],
  ['currentWeek', 5.5, 'rejected'],
  ['totalWeeks', MISSING, 'rejected'],
  ['totalWeeks', null, 'rejected'],
  ['totalWeeks', 0, ['Total weeks must be at least 1']],
  ['totalWeeks', 22, 'accepted'],
  ['totalWeeks', 23, ['Total weeks cannot exceed 22']],
  ['totalWeeks', 18.5, 'rejected'],
];

const gameCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', '', ['Game ID is required']],
  ['homeTeamId', MISSING, 'rejected'],
  ['homeTeamId', null, 'rejected'],
  ['homeTeamId', '', ['Home team ID is required']],
  ['awayTeamId', MISSING, 'rejected'],
  ['awayTeamId', 7, 'rejected'],
  ['awayTeamId', '', ['Away team ID is required']],
  ['stadiumId', MISSING, 'rejected'],
  ['stadiumId', '', ['Stadium ID is required']],
  ['seasonId', MISSING, 'rejected'],
  ['seasonId', '', ['Season ID is required']],
  ['scheduledDate', MISSING, 'rejected'],
  ['scheduledDate', null, 'rejected'],
  ['scheduledDate', '', ['Scheduled date is required']],
  ['scheduledDate', 'next Sunday', 'accepted'],
  ['week', MISSING, 'rejected'],
  ['week', null, 'rejected'],
  ['week', '1', 'rejected'],
  ['week', 0, ['Week must be at least 1']],
  ['week', 22, 'accepted'],
  ['week', 23, ['Week cannot exceed 22']],
  ['week', 1.5, 'rejected'],
  ['status', MISSING, gameStatusMessage],
  ['status', null, gameStatusMessage],
  ['status', '', gameStatusMessage],
  ['status', 'final', gameStatusMessage],
  ['status', 'in_progress', 'accepted'],
  ['status', 'completed', 'accepted'],
  ['status', 'postponed', 'accepted'],
  ['homeScore', MISSING, 'rejected'],
  ['homeScore', null, 'rejected'],
  ['homeScore', -1, ['Home score cannot be negative']],
  ['homeScore', 3.5, 'rejected'],
  ['awayScore', MISSING, 'rejected'],
  ['awayScore', -1, ['Away score cannot be negative']],
  ['awayScore', 21, 'accepted'],
  ['quarter', MISSING, 'rejected'],
  ['quarter', -1, ['Quarter cannot be negative']],
  ['quarter', 5, 'accepted'],
  ['quarter', 6, ['Quarter cannot exceed 5 (overtime)']],
  ['quarter', 1.5, 'rejected'],
  ['timeRemaining', MISSING, 'accepted'],
  ['timeRemaining', null, 'accepted'],
  ['timeRemaining', 900, 'rejected'],
  ['timeRemaining', '', timeMessage],
  ['timeRemaining', '0:07', 'accepted'],
  ['timeRemaining', '9:5', timeMessage],
  ['timeRemaining', '60:00', timeMessage],
  ['timeRemaining', '15:60', timeMessage],
  ['timeRemaining', '15-00', timeMessage],
  ['possession', MISSING, 'accepted'],
  ['possession', 'team-buf', 'accepted'],
  ['possession', '', 'rejected'],
];

const playCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', '', ['Play ID is required']],
  ['gameId', MISSING, 'rejected'],
  ['gameId', null, 'rejected'],
  ['gameId', '', ['Game ID is required']],
  ['quarter', MISSING, 'rejected'],
  ['quarter', 0, ['Quarter must be at least 1']],
  ['quarter', 5, 'accepted'],
  ['quarter', 6, ['Quarter cannot exceed 5 (overtime)']],
  ['quarter', 1.5, 'rejected'],
  ['time', MISSING, 'rejected'],
  ['time', null, 'rejected'],
  ['time', '', timeMessage],
  ['time', '60:00', timeMessage],
  ['time', '0:00', 'accepted'],
  ['down', MISSING, 'rejected'],
  ['down', '1', 'rejected'],
  ['down', 0, ['Down must be at least 1']],
  ['down', 4, 'accepted'],
  ['down', 5, ['Down cannot exceed 4']],
  ['down', 2.5, 'rejected'],
  ['distance', MISSING, 'rejected'],
  ['distance', -1, ['Distance cannot be negative']],
  ['distance', 0, 'accepted'],
  ['distance', 100, 'accepted'],
  ['distance', 101, ['Distance cannot exceed 100 yards']],
  ['yardLine', MISSING, 'rejected'],
  ['yardLine', -1, ['Yard line cannot be negative']],
  ['yardLine', 0, 'accepted'],
  ['yardLine', 100, 'accepted'],
  ['yardLine', 101, ['Yard line cannot exceed 100']],
  ['yardLine', 25.5, 'rejected'],
  ['playType', MISSING, playTypeMessage],
  ['playType', null, playTypeMessage],
  ['playType', '', playTypeMessage],
  ['playType', 'hail_mary', playTypeMessage],
  ['playType', 'qb_sneak', 'accepted'],
  ['playType', 'two_point_conversion', 'accepted'],
  ['result', MISSING, 'rejected'],
  ['result', '', ['Result is required']],
  ['result', 'a'.repeat(500), 'accepted'],
  ['result', 'a'.repeat(501), ['Result must be 500 characters or less']],
  ['yardsGained', MISSING, 'rejected'],
  ['yardsGained', null, 'rejected'],
  ['yardsGained', -101, ['Yards gained cannot be less than -100']],
  ['yardsGained', -100, 'accepted'],
  ['yardsGained', 100, 'accepted'],
  ['yardsGained', 101, ['Yards gained cannot exceed 100']],
  ['yardsGained', 1.5, 'rejected'],
  ['playerId', MISSING, 'accepted'],
  ['playerId', null, 'accepted'],
  ['playerId', '', 'rejected'],
  ['description', MISSING, 'rejected'],
  ['description', '', ['Description is required']],
  ['description', 'a'.repeat(1000), 'accepted'],
  ['description', 'a'.repeat(1001), ['Description must be 1000 characters or less']],
  ['teamId', MISSING, 'rejected'],
  ['teamId', '', ['Team ID is required']],
  ['isScoring', MISSING, 'rejected'],
  ['isScoring', null, 'rejected'],
  ['isScoring', 'false', 'rejected'],
  ['isScoring', 0, 'rejected'],
  ['isScoring', true, 'accepted'],
];

const teamGameStatsCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', '', ['ID is required']],
  ['gameId', MISSING, 'rejected'],
  ['gameId', '', ['Game ID is required']],
  ['teamId', MISSING, 'rejected'],
  ['teamId', '', ['Team ID is required']],
  ...['totalYards', 'passingYards', 'rushingYards'].flatMap((stat): FieldCase[] => [
    [stat, null, 'rejected'],
    [stat, '5', 'rejected'],
    [stat, 2.5, 'rejected'],
  ]),
  ['turnovers', null, 'rejected'],
  ['turnovers', -1, ['Turnovers cannot be negative']],
  ['turnovers', 0, 'accepted'],
  ['turnovers', 1.5, 'rejected'],
  ['timeOfPossession', MISSING, 'accepted'],
  ['timeOfPossession', null, 'accepted'],
  ['timeOfPossession', '', timeMessage],
  ['timeOfPossession', '61:00', timeMessage],
  ['timeOfPossession', '28:40', 'accepted'],
  ['firstDowns', null, 'rejected'],
  ['firstDowns', -1, ['First downs cannot be negative']],
  ['firstDowns', 0, 'accepted'],
  ['thirdDownConversions', null, 'rejected'],
  ['thirdDownConversions', -1, 'rejected'],
  ['thirdDownConversions', 0, 'accepted'],
  ['thirdDownConversions', 1.5, 'rejected'],
  ['thirdDownAttempts', null, 'rejected'],
  ['thirdDownAttempts', -1, 'rejected'],
  ['thirdDownAttempts', 20, 'accepted'],
  ['penalties', null, 'rejected'],
  ['penalties', -1, ['Penalties cannot be negative']],
  ['penalties', 0, 'accepted'],
  ['penaltyYards', null, 'rejected'],
  ['penaltyYards', -1, ['Penalty yards cannot be negative']],
  ['penaltyYards', 0, 'accepted'],
];

describe('seasonSchema', () => {
  it('returns a valid season without unknown keys', () => {
    expect(seasonSchema.parse({ ...season, extra: true })).toEqual(season);
  });

  it.each(seasonCases)('%s = %o', (field, value, expected) => {
    checkField(seasonSchema, season, [field, value, expected]);
  });

  it('keeps the current week within the season', () => {
    expect(seasonSchema.parse({ ...season, currentWeek: 18 })).toEqual({
      ...season,
      currentWeek: 18,
    });
    expect(messagesAt(seasonSchema, { ...season, currentWeek: 19 }, '')).toEqual([
      currentWeekMessage,
    ]);
  });

  it('starts the season before it ends', () => {
    const late = '2027-02-01T00:00:00Z';
    expect(messagesAt(seasonSchema, { ...season, startDate: late }, '')).toEqual([datesMessage]);
    expect(messagesAt(seasonSchema, { ...season, startDate: season.endDate }, '')).toEqual([
      datesMessage,
    ]);
    expect(seasonSchema.parse({ ...season, startDate: late, endDate: null })).toEqual({
      ...season,
      startDate: late,
      endDate: null,
    });
  });

  it('reports both rules, after a field out of range', () => {
    const input = { ...season, year: 1919, currentWeek: 19, startDate: '2027-02-01T00:00:00Z' };
    expect(messagesAt(seasonSchema, input, 'year')).toEqual(['Year must be 1920 or later']);
    expect(messagesAt(seasonSchema, input, '')).toEqual([currentWeekMessage, datesMessage]);
  });
});

describe('createSeasonSchema and updateSeasonSchema', () => {
  const { id: _id, ...newSeason } = season;

  it('creates a season without its id and without the season rules', () => {
    expect(createSeasonSchema.parse(season)).toEqual(newSeason);
    const outOfOrder = { ...newSeason, currentWeek: 19, startDate: '2027-02-01T00:00:00Z' };
    expect(createSeasonSchema.parse(outOfOrder)).toEqual(outOfOrder);
    expect(messagesAt(createSeasonSchema, { ...newSeason, status: 'offseason' }, 'status')).toEqual(
      seasonStatusMessage
    );
  });

  it('updates any subset of fields and drops the id', () => {
    expect(updateSeasonSchema.parse({})).toEqual({});
    expect(updateSeasonSchema.parse({ id: 'season-2027', currentWeek: 6 })).toEqual({
      currentWeek: 6,
    });
    expect(messagesAt(updateSeasonSchema, { status: 'offseason' }, 'status')).toEqual(
      seasonStatusMessage
    );
    expect(messagesAt(updateSeasonSchema, { endDate: '2027-01-10' }, 'endDate')).toEqual(
      endDateMessage
    );
  });
});

describe('gameSchema', () => {
  it('returns a valid game without unknown keys', () => {
    expect(gameSchema.parse({ ...game, extra: true })).toEqual(game);
  });

  it.each(gameCases)('%s = %o', (field, value, expected) => {
    checkField(gameSchema, game, [field, value, expected]);
  });

  it('rejects a team playing itself, after a field out of range', () => {
    expect(messagesAt(gameSchema, { ...game, awayTeamId: 'team-buf' }, '')).toEqual(
      sameTeamsMessage
    );
    const input = { ...game, awayTeamId: 'team-buf', week: 23 };
    expect(messagesAt(gameSchema, input, 'week')).toEqual(['Week cannot exceed 22']);
    expect(messagesAt(gameSchema, input, '')).toEqual(sameTeamsMessage);
  });
});

describe('createGameSchema and updateGameSchema', () => {
  const { id: _id, ...newGame } = game;

  it('creates a game without its id and without the same-team rule', () => {
    expect(createGameSchema.parse(game)).toEqual(newGame);
    expect(createGameSchema.parse({ ...newGame, awayTeamId: 'team-buf' })).toEqual({
      ...newGame,
      awayTeamId: 'team-buf',
    });
  });

  it('updates any subset of fields and drops the id', () => {
    expect(updateGameSchema.parse({})).toEqual({});
    expect(updateGameSchema.parse({ id: 'game-2', homeScore: 7, quarter: 2 })).toEqual({
      homeScore: 7,
      quarter: 2,
    });
    expect(messagesAt(updateGameSchema, { status: 'final' }, 'status')).toEqual(gameStatusMessage);
    expect(messagesAt(updateGameSchema, { homeScore: -1 }, 'homeScore')).toEqual([
      'Home score cannot be negative',
    ]);
    expect(messagesAt(updateGameSchema, { timeRemaining: '60:00' }, 'timeRemaining')).toEqual(
      timeMessage
    );
  });
});

describe('playSchema', () => {
  it('returns a valid play without unknown keys', () => {
    expect(playSchema.parse({ ...play, extra: true })).toEqual(play);
  });

  it.each(playCases)('%s = %o', (field, value, expected) => {
    checkField(playSchema, play, [field, value, expected]);
  });
});

describe('createPlaySchema and updatePlaySchema', () => {
  const { id: _id, ...newPlay } = play;

  it('creates a play without its id', () => {
    expect(createPlaySchema.parse(play)).toEqual(newPlay);
    expect(messagesAt(createPlaySchema, { ...newPlay, playType: 'hail_mary' }, 'playType')).toEqual(
      playTypeMessage
    );
  });

  it('requires the keys and checks each field it gets', () => {
    const keys = { id: 'play-1', gameId: 'game-1' };
    expect(updatePlaySchema.parse(keys)).toEqual(keys);
    expect(updatePlaySchema.parse({ ...keys, down: 3 })).toEqual({ ...keys, down: 3 });
    expect(messagesAt(updatePlaySchema, { id: 'play-1' }, 'gameId')).not.toEqual([]);
    expect(messagesAt(updatePlaySchema, { gameId: 'game-1' }, 'id')).not.toEqual([]);
    expect(messagesAt(updatePlaySchema, { ...keys, gameId: '' }, 'gameId')).toEqual([
      'Game ID is required',
    ]);
    expect(messagesAt(updatePlaySchema, { ...keys, down: 5 }, 'down')).toEqual([
      'Down cannot exceed 4',
    ]);
  });
});

describe('teamGameStatsSchema', () => {
  it('returns valid stats without unknown keys', () => {
    expect(teamGameStatsSchema.parse({ ...teamGameStats, extra: true })).toEqual(teamGameStats);
  });

  it('fills every missing stat with 0', () => {
    const keys = { id: 'tgs-1', gameId: 'game-1', teamId: 'team-buf' };
    expect(teamGameStatsSchema.parse(keys)).toEqual(zeroTeamGameStats);
  });

  it.each(defaultedTeamGameStats)('fills a missing %s with 0', (stat) => {
    expect(teamGameStatsSchema.parse(withField(zeroTeamGameStats, stat, MISSING))).toEqual(
      zeroTeamGameStats
    );
  });

  it.each(teamGameStatsCases)('%s = %o', (field, value, expected) => {
    checkField(teamGameStatsSchema, teamGameStats, [field, value, expected]);
  });

  it('accepts negative yards that add up', () => {
    const input = { ...teamGameStats, totalYards: -5, passingYards: -10, rushingYards: 5 };
    expect(teamGameStatsSchema.parse(input)).toEqual(input);
  });

  it('checks third downs and total yards', () => {
    expect(
      messagesAt(teamGameStatsSchema, { ...teamGameStats, thirdDownConversions: 13 }, '')
    ).toEqual([thirdDownMessage]);
    expect(messagesAt(teamGameStatsSchema, { ...teamGameStats, totalYards: 401 }, '')).toEqual([
      totalYardsMessage,
    ]);
    expect(
      messagesAt(
        teamGameStatsSchema,
        { ...teamGameStats, thirdDownConversions: 13, totalYards: 401 },
        ''
      )
    ).toEqual([thirdDownMessage, totalYardsMessage]);
  });

  it('checks the totals with the defaults filled in, after a field out of range', () => {
    const keys = { id: 'tgs-1', gameId: 'game-1', teamId: 'team-buf' };
    expect(messagesAt(teamGameStatsSchema, { ...keys, totalYards: 10 }, '')).toEqual([
      totalYardsMessage,
    ]);
    expect(messagesAt(teamGameStatsSchema, { ...keys, thirdDownConversions: 1 }, '')).toEqual([
      thirdDownMessage,
    ]);
    const input = { ...teamGameStats, turnovers: -1, totalYards: 401 };
    expect(messagesAt(teamGameStatsSchema, input, 'turnovers')).toEqual([
      'Turnovers cannot be negative',
    ]);
    expect(messagesAt(teamGameStatsSchema, input, '')).toEqual([totalYardsMessage]);
  });
});

describe('createTeamGameStatsSchema', () => {
  it('fills the defaults without its id and without the totals rules', () => {
    const { id: _id, ...zeroNewStats } = zeroTeamGameStats;
    expect(
      createTeamGameStatsSchema.parse({ gameId: 'game-1', teamId: 'team-buf', totalYards: 10 })
    ).toEqual({ ...zeroNewStats, totalYards: 10 });
    expect(createTeamGameStatsSchema.parse(teamGameStats)).toEqual(
      withField(teamGameStats, 'id', MISSING)
    );
  });
});

describe('updateTeamGameStatsSchema', () => {
  it('returns only the stats it gets', () => {
    expect(updateTeamGameStatsSchema.parse({ id: 'tgs-1' })).toEqual({ id: 'tgs-1' });
    expect(updateTeamGameStatsSchema.parse({ id: 'tgs-1', totalYards: 300 })).toEqual({
      id: 'tgs-1',
      totalYards: 300,
    });
    expect(updateTeamGameStatsSchema.parse({ id: 'tgs-1', timeOfPossession: null })).toEqual({
      id: 'tgs-1',
      timeOfPossession: null,
    });
  });

  it('requires the id and checks each stat it gets but not the totals', () => {
    expect(messagesAt(updateTeamGameStatsSchema, { totalYards: 300 }, 'id')).not.toEqual([]);
    expect(messagesAt(updateTeamGameStatsSchema, { id: '' }, 'id')).toEqual(['ID is required']);
    expect(
      messagesAt(updateTeamGameStatsSchema, { id: 'tgs-1', turnovers: -1 }, 'turnovers')
    ).toEqual(['Turnovers cannot be negative']);
    expect(
      updateTeamGameStatsSchema.parse({
        id: 'tgs-1',
        thirdDownConversions: 9,
        thirdDownAttempts: 1,
      })
    ).toEqual({ id: 'tgs-1', thirdDownConversions: 9, thirdDownAttempts: 1 });
  });
});

describe('gameSummarySchema', () => {
  const awayTeamStats = { ...teamGameStats, id: 'tgs-2', teamId: 'team-kc' };
  const summary = {
    game,
    homeTeamStats: teamGameStats,
    awayTeamStats,
    scoringPlays: [{ ...play, isScoring: true }],
  };

  it('returns a valid summary without unknown keys at any level', () => {
    expect(
      gameSummarySchema.parse({ ...summary, extra: true, game: { ...game, extra: true } })
    ).toEqual(summary);
    expect(gameSummarySchema.parse({ ...summary, scoringPlays: [] })).toEqual({
      ...summary,
      scoringPlays: [],
    });
  });

  it('fills the team stats defaults', () => {
    const keys = { id: 'tgs-2', gameId: 'game-1', teamId: 'team-kc' };
    expect(gameSummarySchema.parse({ ...summary, awayTeamStats: keys })).toEqual({
      ...summary,
      awayTeamStats: { ...zeroTeamGameStats, ...keys },
    });
  });

  it('reports nested problems under their paths', () => {
    expect(
      messagesAt(
        gameSummarySchema,
        { ...summary, game: { ...game, awayTeamId: 'team-buf' } },
        'game'
      )
    ).toEqual(sameTeamsMessage);
    expect(
      messagesAt(
        gameSummarySchema,
        { ...summary, scoringPlays: [{ ...play, down: 5 }] },
        'scoringPlays.0.down'
      )
    ).toEqual(['Down cannot exceed 4']);
    expect(
      messagesAt(
        gameSummarySchema,
        { ...summary, homeTeamStats: { ...teamGameStats, thirdDownConversions: 13 } },
        'homeTeamStats'
      )
    ).toEqual([thirdDownMessage]);
    expect(
      messagesAt(gameSummarySchema, { ...summary, scoringPlays: 'none' }, 'scoringPlays')
    ).not.toEqual([]);
    expect(messagesAt(gameSummarySchema, withField(summary, 'game', MISSING), 'game')).not.toEqual(
      []
    );
  });
});
