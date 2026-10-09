import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  createPlayerSchema,
  createPlayerStatsSchema,
  playerRatingsSchema,
  playerSchema,
  playerStatsSchema,
  updatePlayerSchema,
  updatePlayerStatsSchema,
} from './player';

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

const player = {
  id: 'player-1',
  firstName: 'Josh',
  lastName: 'Allen',
  position: 'QB',
  teamId: 'team-buf',
  number: 17,
  age: 30,
  height: 77,
  weight: 237,
  college: 'Wyoming',
  experience: 8,
  overallRating: 92,
  salary: 55000000,
  contractYears: 6,
};

const statKeys = { playerId: 'player-1', seasonId: 'season-2026' };

const stats = {
  ...statKeys,
  gamesPlayed: 16,
  passingYards: 4300,
  passingTouchdowns: 30,
  interceptions: 10,
  completions: 380,
  attempts: 560,
  rushingYards: 520,
  rushingTouchdowns: 12,
  carries: 110,
  receivingYards: 0,
  receivingTouchdowns: 0,
  receptions: 1,
  targets: 2,
  tackles: 3,
  sacks: 0.5,
  forcedFumbles: 0,
  defensiveInterceptions: 0,
  fieldGoalsMade: 0,
  fieldGoalsAttempted: 1,
  extraPointsMade: 0,
  extraPointsAttempted: 0,
};

const defaultedStats = [
  'passingYards',
  'passingTouchdowns',
  'interceptions',
  'completions',
  'attempts',
  'rushingYards',
  'rushingTouchdowns',
  'carries',
  'receivingYards',
  'receivingTouchdowns',
  'receptions',
  'targets',
  'tackles',
  'sacks',
  'forcedFumbles',
  'defensiveInterceptions',
  'fieldGoalsMade',
  'fieldGoalsAttempted',
  'extraPointsMade',
  'extraPointsAttempted',
];

const zeroStats = {
  ...statKeys,
  gamesPlayed: 0,
  ...Object.fromEntries(defaultedStats.map((stat) => [stat, 0])),
};

const signedStats = ['rushingYards', 'receivingYards'];
const denominators = ['attempts', 'targets', 'fieldGoalsAttempted', 'extraPointsAttempted'];
const countStats = defaultedStats.filter((stat) => !signedStats.includes(stat) && stat !== 'sacks');

const ratings = {
  playerId: 'player-1',
  speed: 80,
  acceleration: 82,
  strength: 70,
  agility: 78,
  stamina: 90,
  injury: 85,
  toughness: 88,
  awareness: 91,
  throwPower: 99,
  throwAccuracy: 85,
};

const requiredRatings = [
  'speed',
  'acceleration',
  'strength',
  'agility',
  'stamina',
  'injury',
  'toughness',
  'awareness',
];

const optionalRatings = [
  'throwPower',
  'throwAccuracy',
  'carrying',
  'catching',
  'routeRunning',
  'blocking',
  'tackle',
  'hitPower',
  'manCoverage',
  'zoneCoverage',
  'kickPower',
  'kickAccuracy',
];

const positionMessage = ['Invalid position'];

const playerCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', 7, 'rejected'],
  ['id', '', ['Player ID is required']],
  ['firstName', MISSING, 'rejected'],
  ['firstName', null, 'rejected'],
  ['firstName', 7, 'rejected'],
  ['firstName', '', ['First name is required']],
  ['firstName', 'a'.repeat(50), 'accepted'],
  ['firstName', 'a'.repeat(51), ['First name must be 50 characters or less']],
  ['lastName', MISSING, 'rejected'],
  ['lastName', null, 'rejected'],
  ['lastName', '', ['Last name is required']],
  ['lastName', 'a'.repeat(51), ['Last name must be 50 characters or less']],
  ['position', MISSING, positionMessage],
  ['position', null, positionMessage],
  ['position', 1, positionMessage],
  ['position', '', positionMessage],
  ['position', 'qb', positionMessage],
  ['position', 'XX', positionMessage],
  ['position', 'LS', 'accepted'],
  ['position', 'MLB', 'accepted'],
  ['teamId', MISSING, 'accepted'],
  ['teamId', null, 'accepted'],
  ['teamId', '', 'rejected'],
  ['teamId', 7, 'rejected'],
  ['number', MISSING, 'rejected'],
  ['number', null, 'rejected'],
  ['number', '17', 'rejected'],
  ['number', -1, ['Jersey number must be 0 or greater']],
  ['number', 0, 'accepted'],
  ['number', 99, 'accepted'],
  ['number', 100, ['Jersey number must be 99 or less']],
  ['number', 17.5, 'rejected'],
  ['age', MISSING, 'rejected'],
  ['age', null, 'rejected'],
  ['age', 17, ['Player must be at least 18 years old']],
  ['age', 18, 'accepted'],
  ['age', 50, 'accepted'],
  ['age', 51, ['Player age cannot exceed 50']],
  ['age', 30.5, 'rejected'],
  ['height', MISSING, 'rejected'],
  ['height', 59, ['Height must be at least 60 inches (5 feet)']],
  ['height', 60, 'accepted'],
  ['height', 90, 'accepted'],
  ['height', 91, ['Height cannot exceed 90 inches (7.5 feet)']],
  ['height', 77.5, 'rejected'],
  ['weight', MISSING, 'rejected'],
  ['weight', 149, ['Weight must be at least 150 lbs']],
  ['weight', 150, 'accepted'],
  ['weight', 400, 'accepted'],
  ['weight', 401, ['Weight cannot exceed 400 lbs']],
  ['weight', 237.5, 'rejected'],
  ['college', MISSING, 'rejected'],
  ['college', null, 'rejected'],
  ['college', '', ['College is required']],
  ['college', 'a'.repeat(100), 'accepted'],
  ['college', 'a'.repeat(101), ['College name must be 100 characters or less']],
  ['experience', MISSING, 'rejected'],
  ['experience', -1, ['Experience cannot be negative']],
  ['experience', 0, 'accepted'],
  ['experience', 25, 'accepted'],
  ['experience', 26, ['Experience cannot exceed 25 years']],
  ['experience', 8.5, 'rejected'],
  ['overallRating', MISSING, 'rejected'],
  ['overallRating', 39, ['Overall rating must be at least 40']],
  ['overallRating', 40, 'accepted'],
  ['overallRating', 99, 'accepted'],
  ['overallRating', 100, ['Overall rating cannot exceed 99']],
  ['overallRating', 92.5, 'rejected'],
  ['salary', MISSING, 'rejected'],
  ['salary', null, 'rejected'],
  ['salary', '1000', 'rejected'],
  ['salary', -1, ['Salary cannot be negative']],
  ['salary', 0, 'accepted'],
  ['salary', 1234.5, 'accepted'],
  ['contractYears', MISSING, 'rejected'],
  ['contractYears', -1, ['Contract years cannot be negative']],
  ['contractYears', 0, 'accepted'],
  ['contractYears', 10, 'accepted'],
  ['contractYears', 11, ['Contract cannot exceed 10 years']],
  ['contractYears', 2.5, 'rejected'],
];

const statsCases: FieldCase[] = [
  ['playerId', MISSING, 'rejected'],
  ['playerId', null, 'rejected'],
  ['playerId', '', ['Player ID is required']],
  ['seasonId', MISSING, 'rejected'],
  ['seasonId', 2026, 'rejected'],
  ['seasonId', '', ['Season ID is required']],
  ['gamesPlayed', MISSING, 'rejected'],
  ['gamesPlayed', null, 'rejected'],
  ['gamesPlayed', '16', 'rejected'],
  ['gamesPlayed', -1, ['Games played cannot be negative']],
  ['gamesPlayed', 0, 'accepted'],
  ['gamesPlayed', 17, 'accepted'],
  ['gamesPlayed', 18, ['Games played cannot exceed 17']],
  ['gamesPlayed', 16.5, 'rejected'],
  ...countStats.flatMap((stat): FieldCase[] => [
    [stat, null, 'rejected'],
    [stat, '5', 'rejected'],
    [stat, -1, 'rejected'],
    [stat, 2.5, 'rejected'],
    [stat, denominators.includes(stat) ? 1000 : 0, 'accepted'],
  ]),
  ...signedStats.flatMap((stat): FieldCase[] => [
    [stat, null, 'rejected'],
    [stat, '5', 'rejected'],
    [stat, -5, 'accepted'],
    [stat, 2.5, 'rejected'],
  ]),
  ['sacks', null, 'rejected'],
  ['sacks', -0.5, 'rejected'],
  ['sacks', 0, 'accepted'],
  ['sacks', 12.5, 'accepted'],
];

const ratingsCases: FieldCase[] = [
  ['playerId', MISSING, 'rejected'],
  ['playerId', null, 'rejected'],
  ['playerId', '', ['Player ID is required']],
  ...requiredRatings.flatMap((rating): FieldCase[] => [
    [rating, MISSING, 'rejected'],
    [rating, null, 'rejected'],
    [rating, '80', 'rejected'],
    [rating, -1, 'rejected'],
    [rating, 0, 'accepted'],
    [rating, 99, 'accepted'],
    [rating, 100, 'rejected'],
    [rating, 50.5, 'rejected'],
  ]),
  ...optionalRatings.flatMap((rating): FieldCase[] => [
    [rating, MISSING, 'accepted'],
    [rating, null, 'rejected'],
    [rating, -1, 'rejected'],
    [rating, 0, 'accepted'],
    [rating, 99, 'accepted'],
    [rating, 100, 'rejected'],
    [rating, 50.5, 'rejected'],
  ]),
];

describe('playerSchema', () => {
  it('returns a valid player without unknown keys', () => {
    expect(playerSchema.parse({ ...player, extra: true })).toEqual(player);
  });

  it.each(playerCases)('%s = %o', (field, value, expected) => {
    checkField(playerSchema, player, [field, value, expected]);
  });
});

describe('createPlayerSchema and updatePlayerSchema', () => {
  const { id: _id, ...newPlayer } = player;

  it('creates a player without its id', () => {
    expect(createPlayerSchema.parse(newPlayer)).toEqual(newPlayer);
    expect(createPlayerSchema.parse(player)).toEqual(newPlayer);
    expect(messagesAt(createPlayerSchema, { ...newPlayer, position: 'XX' }, 'position')).toEqual(
      positionMessage
    );
  });

  it('updates any subset of fields and drops the id', () => {
    expect(updatePlayerSchema.parse({})).toEqual({});
    expect(updatePlayerSchema.parse({ id: 'player-2', overallRating: 95 })).toEqual({
      overallRating: 95,
    });
    expect(updatePlayerSchema.parse({ teamId: null })).toEqual({ teamId: null });
    expect(messagesAt(updatePlayerSchema, { position: 'XX' }, 'position')).toEqual(positionMessage);
    expect(messagesAt(updatePlayerSchema, { age: 51 }, 'age')).toEqual([
      'Player age cannot exceed 50',
    ]);
  });
});

describe('playerStatsSchema', () => {
  it('returns valid stats without unknown keys', () => {
    expect(playerStatsSchema.parse({ ...stats, extra: true })).toEqual(stats);
    expect(createPlayerStatsSchema.parse(stats)).toEqual(stats);
  });

  it('fills every missing stat with 0', () => {
    expect(playerStatsSchema.parse({ ...statKeys, gamesPlayed: 0 })).toEqual(zeroStats);
  });

  it.each(defaultedStats)('fills a missing %s with 0', (stat) => {
    expect(playerStatsSchema.parse(withField(zeroStats, stat, MISSING))).toEqual(zeroStats);
  });

  it.each(statsCases)('%s = %o', (field, value, expected) => {
    checkField(playerStatsSchema, stats, [field, value, expected]);
  });

  it.each([
    ['completions', 'attempts', 'Completions cannot exceed attempts'],
    ['receptions', 'targets', 'Receptions cannot exceed targets'],
    [
      'fieldGoalsMade',
      'fieldGoalsAttempted',
      'Field goals made cannot exceed field goals attempted',
    ],
    [
      'extraPointsMade',
      'extraPointsAttempted',
      'Extra points made cannot exceed extra points attempted',
    ],
  ])('rejects more %s than %s', (made, attempted, message) => {
    expect(playerStatsSchema.parse({ ...stats, [made]: 5, [attempted]: 5 })).toEqual({
      ...stats,
      [made]: 5,
      [attempted]: 5,
    });
    expect(messagesAt(playerStatsSchema, { ...stats, [made]: 6, [attempted]: 5 }, '')).toEqual([
      message,
    ]);
    expect(
      messagesAt(playerStatsSchema, withField({ ...stats, [made]: 1 }, attempted, MISSING), '')
    ).toEqual([message]);
  });

  it('reports every broken total, after a field out of range', () => {
    const input = { ...stats, gamesPlayed: 18, completions: 600, receptions: 3 };
    expect(messagesAt(playerStatsSchema, input, 'gamesPlayed')).toEqual([
      'Games played cannot exceed 17',
    ]);
    expect(messagesAt(playerStatsSchema, input, '')).toEqual([
      'Completions cannot exceed attempts',
      'Receptions cannot exceed targets',
    ]);
  });
});

describe('updatePlayerStatsSchema', () => {
  it('returns only the stats it gets', () => {
    expect(updatePlayerStatsSchema.parse(statKeys)).toEqual(statKeys);
    expect(updatePlayerStatsSchema.parse({ ...statKeys, passingYards: 10 })).toEqual({
      ...statKeys,
      passingYards: 10,
    });
    expect(updatePlayerStatsSchema.parse({ ...statKeys, gamesPlayed: 3, sacks: 1.5 })).toEqual({
      ...statKeys,
      gamesPlayed: 3,
      sacks: 1.5,
    });
  });

  it('requires the keys', () => {
    expect(
      messagesAt(updatePlayerStatsSchema, { seasonId: 'season-2026' }, 'playerId')
    ).not.toEqual([]);
    expect(messagesAt(updatePlayerStatsSchema, { playerId: 'player-1' }, 'seasonId')).not.toEqual(
      []
    );
    expect(messagesAt(updatePlayerStatsSchema, { ...statKeys, playerId: '' }, 'playerId')).toEqual([
      'Player ID is required',
    ]);
  });

  it('checks each stat it gets but not the totals', () => {
    expect(
      messagesAt(updatePlayerStatsSchema, { ...statKeys, gamesPlayed: 18 }, 'gamesPlayed')
    ).toEqual(['Games played cannot exceed 17']);
    expect(
      messagesAt(updatePlayerStatsSchema, { ...statKeys, passingYards: -1 }, 'passingYards')
    ).not.toEqual([]);
    expect(
      messagesAt(updatePlayerStatsSchema, { ...statKeys, tackles: null }, 'tackles')
    ).not.toEqual([]);
    expect(updatePlayerStatsSchema.parse({ ...statKeys, completions: 30, attempts: 10 })).toEqual({
      ...statKeys,
      completions: 30,
      attempts: 10,
    });
  });
});

describe('playerRatingsSchema', () => {
  it('returns valid ratings without unknown keys', () => {
    expect(playerRatingsSchema.parse({ ...ratings, extra: true })).toEqual(ratings);
  });

  it.each(ratingsCases)('%s = %o', (field, value, expected) => {
    checkField(playerRatingsSchema, ratings, [field, value, expected]);
  });
});
