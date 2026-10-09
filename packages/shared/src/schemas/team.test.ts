import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  createStadiumSchema,
  createTeamSchema,
  createTeamStatsSchema,
  stadiumSchema,
  teamSchema,
  teamStatsSchema,
  updateStadiumSchema,
  updateTeamSchema,
  updateTeamStatsSchema,
} from './team';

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

const stadium = {
  id: 'stadium-1',
  name: 'Highmark Stadium',
  city: 'Orchard Park',
  state: 'NY',
  capacity: 71608,
  surfaceType: 'turf',
  roofType: 'open',
};

const team = {
  id: 'team-buf',
  name: 'Bills',
  city: 'Buffalo',
  abbreviation: 'BUF',
  conference: 'AFC',
  division: 'East',
  logoUrl: 'https://example.com/bills.png',
  primaryColor: '#00338D',
  secondaryColor: '#C60C30',
  stadiumId: 'stadium-1',
};

const teamStats = {
  teamId: 'team-buf',
  seasonId: 'season-2026',
  wins: 10,
  losses: 6,
  ties: 1,
  pointsFor: 400,
  pointsAgainst: 300,
  divisionRank: 1,
  conferenceRank: 3,
};

const surfaceMessage = ['Surface type must be grass or turf'];
const roofMessage = ['Roof type must be open, dome, or retractable'];
const conferenceMessage = ['Conference must be AFC or NFC'];
const divisionMessage = ['Division must be North, South, East, or West'];
const abbreviationMessage = ['Abbreviation must be exactly 3 characters'];
const primaryColorMessage = ['Primary color must be a valid hex color (e.g., #FF0000)'];
const secondaryColorMessage = ['Secondary color must be a valid hex color (e.g., #0000FF)'];
const logoUrlMessage = ['Logo URL must be a valid URL'];
const totalGamesMessage = ['Total games (wins + losses + ties) cannot exceed 17'];

const stadiumCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', 7, 'rejected'],
  ['id', '', ['Stadium ID is required']],
  ['name', MISSING, 'rejected'],
  ['name', null, 'rejected'],
  ['name', 7, 'rejected'],
  ['name', '', ['Stadium name is required']],
  ['name', 'a'.repeat(100), 'accepted'],
  ['name', 'a'.repeat(101), ['Stadium name must be 100 characters or less']],
  ['city', MISSING, 'rejected'],
  ['city', null, 'rejected'],
  ['city', 7, 'rejected'],
  ['city', '', ['City is required']],
  ['city', 'a'.repeat(50), 'accepted'],
  ['city', 'a'.repeat(51), ['City must be 50 characters or less']],
  ['state', MISSING, 'rejected'],
  ['state', null, 'rejected'],
  ['state', 7, 'rejected'],
  ['state', '', ['State is required']],
  ['state', 'N', ['State is required']],
  ['state', 'a'.repeat(50), 'accepted'],
  ['state', 'a'.repeat(51), ['State must be 50 characters or less']],
  ['capacity', MISSING, 'rejected'],
  ['capacity', null, 'rejected'],
  ['capacity', '71608', 'rejected'],
  ['capacity', 999, ['Capacity must be at least 1,000']],
  ['capacity', 1000, 'accepted'],
  ['capacity', 150000, 'accepted'],
  ['capacity', 150001, ['Capacity must be 150,000 or less']],
  ['capacity', 71608.5, 'rejected'],
  ['surfaceType', MISSING, surfaceMessage],
  ['surfaceType', null, surfaceMessage],
  ['surfaceType', 1, surfaceMessage],
  ['surfaceType', '', surfaceMessage],
  ['surfaceType', 'Grass', surfaceMessage],
  ['surfaceType', 'dirt', surfaceMessage],
  ['surfaceType', 'grass', 'accepted'],
  ['roofType', MISSING, roofMessage],
  ['roofType', null, roofMessage],
  ['roofType', 1, roofMessage],
  ['roofType', 'closed', roofMessage],
  ['roofType', 'dome', 'accepted'],
  ['roofType', 'retractable', 'accepted'],
];

const teamCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', 7, 'rejected'],
  ['id', '', ['Team ID is required']],
  ['name', MISSING, 'rejected'],
  ['name', null, 'rejected'],
  ['name', 7, 'rejected'],
  ['name', '', ['Team name is required']],
  ['name', 'a'.repeat(50), 'accepted'],
  ['name', 'a'.repeat(51), ['Team name must be 50 characters or less']],
  ['city', MISSING, 'rejected'],
  ['city', null, 'rejected'],
  ['city', '', ['City is required']],
  ['city', 'a'.repeat(51), ['City must be 50 characters or less']],
  ['abbreviation', MISSING, 'rejected'],
  ['abbreviation', null, 'rejected'],
  ['abbreviation', 3, 'rejected'],
  ['abbreviation', '', abbreviationMessage],
  ['abbreviation', 'BU', abbreviationMessage],
  ['abbreviation', 'BUFF', abbreviationMessage],
  ['conference', MISSING, conferenceMessage],
  ['conference', null, conferenceMessage],
  ['conference', 1, conferenceMessage],
  ['conference', 'afc', conferenceMessage],
  ['conference', 'XFL', conferenceMessage],
  ['conference', 'NFC', 'accepted'],
  ['division', MISSING, divisionMessage],
  ['division', null, divisionMessage],
  ['division', 'Central', divisionMessage],
  ['division', 'North', 'accepted'],
  ['logoUrl', MISSING, 'accepted'],
  ['logoUrl', null, 'accepted'],
  ['logoUrl', 42, 'rejected'],
  ['logoUrl', '', logoUrlMessage],
  ['logoUrl', 'not-a-url', logoUrlMessage],
  ['logoUrl', 'bills.png', logoUrlMessage],
  ['primaryColor', MISSING, 'rejected'],
  ['primaryColor', null, 'rejected'],
  ['primaryColor', '', primaryColorMessage],
  ['primaryColor', '#00338', primaryColorMessage],
  ['primaryColor', '00338D', primaryColorMessage],
  ['primaryColor', '#00338G', primaryColorMessage],
  ['primaryColor', 'blue', primaryColorMessage],
  ['primaryColor', '#00338d', 'accepted'],
  ['secondaryColor', MISSING, 'rejected'],
  ['secondaryColor', null, 'rejected'],
  ['secondaryColor', '', secondaryColorMessage],
  ['secondaryColor', '#C60C3', secondaryColorMessage],
  ['secondaryColor', 'red', secondaryColorMessage],
  ['secondaryColor', '#c60c30', 'accepted'],
  ['stadiumId', MISSING, 'rejected'],
  ['stadiumId', null, 'rejected'],
  ['stadiumId', '', ['Stadium ID is required']],
];

const teamStatsCases: FieldCase[] = [
  ['teamId', MISSING, 'rejected'],
  ['teamId', null, 'rejected'],
  ['teamId', '', ['Team ID is required']],
  ['seasonId', MISSING, 'rejected'],
  ['seasonId', 2026, 'rejected'],
  ['seasonId', '', ['Season ID is required']],
  ['wins', MISSING, 'rejected'],
  ['wins', null, 'rejected'],
  ['wins', '10', 'rejected'],
  ['wins', -1, ['Wins cannot be negative']],
  ['wins', 0, 'accepted'],
  ['wins', 18, ['Wins cannot exceed 17']],
  ['wins', 9.5, 'rejected'],
  ['losses', MISSING, 'rejected'],
  ['losses', -1, ['Losses cannot be negative']],
  ['losses', 18, ['Losses cannot exceed 17']],
  ['losses', 5.5, 'rejected'],
  ['ties', MISSING, 'rejected'],
  ['ties', -1, ['Ties cannot be negative']],
  ['ties', 18, ['Ties cannot exceed 17']],
  ['ties', 0, 'accepted'],
  ['pointsFor', MISSING, 'rejected'],
  ['pointsFor', -1, ['Points for cannot be negative']],
  ['pointsFor', 0, 'accepted'],
  ['pointsFor', 400.5, 'rejected'],
  ['pointsAgainst', MISSING, 'rejected'],
  ['pointsAgainst', -1, ['Points against cannot be negative']],
  ['pointsAgainst', 300.5, 'rejected'],
  ['divisionRank', MISSING, 'accepted'],
  ['divisionRank', null, 'accepted'],
  ['divisionRank', 0, 'rejected'],
  ['divisionRank', 4, 'accepted'],
  ['divisionRank', 5, 'rejected'],
  ['divisionRank', 1.5, 'rejected'],
  ['conferenceRank', MISSING, 'accepted'],
  ['conferenceRank', null, 'accepted'],
  ['conferenceRank', 0, 'rejected'],
  ['conferenceRank', 16, 'accepted'],
  ['conferenceRank', 17, 'rejected'],
];

describe('stadiumSchema', () => {
  it('returns a valid stadium without unknown keys', () => {
    expect(stadiumSchema.parse({ ...stadium, extra: true })).toEqual(stadium);
  });

  it.each(stadiumCases)('%s = %o', (field, value, expected) => {
    checkField(stadiumSchema, stadium, [field, value, expected]);
  });

  it('rejects anything but an object', () => {
    expect(stadiumSchema.safeParse(null).success).toBe(false);
    expect(stadiumSchema.safeParse('stadium').success).toBe(false);
  });
});

describe('createStadiumSchema and updateStadiumSchema', () => {
  const { id: _id, ...newStadium } = stadium;

  it('creates a stadium without its id', () => {
    expect(createStadiumSchema.parse(newStadium)).toEqual(newStadium);
    expect(createStadiumSchema.parse(stadium)).toEqual(newStadium);
    expect(messagesAt(createStadiumSchema, { ...newStadium, capacity: 999 }, 'capacity')).toEqual([
      'Capacity must be at least 1,000',
    ]);
  });

  it('updates any subset of fields and drops the id', () => {
    expect(updateStadiumSchema.parse({})).toEqual({});
    expect(updateStadiumSchema.parse({ id: 'stadium-2', name: 'New Era Field' })).toEqual({
      name: 'New Era Field',
    });
    expect(messagesAt(updateStadiumSchema, { capacity: 150001 }, 'capacity')).toEqual([
      'Capacity must be 150,000 or less',
    ]);
    expect(messagesAt(updateStadiumSchema, { roofType: 'closed' }, 'roofType')).toEqual(
      roofMessage
    );
    expect(messagesAt(updateStadiumSchema, { name: null }, 'name')).not.toEqual([]);
  });
});

describe('teamSchema', () => {
  it('returns a valid team without unknown keys', () => {
    expect(teamSchema.parse({ ...team, extra: true })).toEqual(team);
  });

  it('upper-cases the abbreviation', () => {
    expect(teamSchema.parse({ ...team, abbreviation: 'buf' })).toEqual(team);
    expect(teamSchema.parse({ ...team, abbreviation: 'Buf' })).toEqual(team);
  });

  it.each(teamCases)('%s = %o', (field, value, expected) => {
    checkField(teamSchema, team, [field, value, expected]);
  });
});

describe('createTeamSchema and updateTeamSchema', () => {
  const { id: _id, ...newTeam } = team;

  it('creates a team without its id', () => {
    expect(createTeamSchema.parse({ ...newTeam, abbreviation: 'buf' })).toEqual(newTeam);
    expect(createTeamSchema.parse(team)).toEqual(newTeam);
    expect(messagesAt(createTeamSchema, { ...newTeam, conference: 'XFL' }, 'conference')).toEqual(
      conferenceMessage
    );
  });

  it('updates any subset of fields and drops the id', () => {
    expect(updateTeamSchema.parse({})).toEqual({});
    expect(updateTeamSchema.parse({ id: 'team-kc', abbreviation: 'kcc' })).toEqual({
      abbreviation: 'KCC',
    });
    expect(updateTeamSchema.parse({ logoUrl: null })).toEqual({ logoUrl: null });
    expect(messagesAt(updateTeamSchema, { abbreviation: 'kc' }, 'abbreviation')).toEqual(
      abbreviationMessage
    );
    expect(messagesAt(updateTeamSchema, { division: 'Central' }, 'division')).toEqual(
      divisionMessage
    );
    expect(messagesAt(updateTeamSchema, { primaryColor: 'blue' }, 'primaryColor')).toEqual(
      primaryColorMessage
    );
  });
});

describe('teamStatsSchema', () => {
  it('returns valid stats without unknown keys', () => {
    expect(teamStatsSchema.parse({ ...teamStats, extra: true })).toEqual(teamStats);
    expect(createTeamStatsSchema.parse(teamStats)).toEqual(teamStats);
  });

  it.each(teamStatsCases)('%s = %o', (field, value, expected) => {
    checkField(teamStatsSchema, teamStats, [field, value, expected]);
  });

  it('allows 17 games and rejects more', () => {
    expect(teamStatsSchema.parse({ ...teamStats, wins: 10, losses: 7, ties: 0 })).toEqual({
      ...teamStats,
      wins: 10,
      losses: 7,
      ties: 0,
    });
    expect(messagesAt(teamStatsSchema, { ...teamStats, wins: 10, losses: 7, ties: 1 }, '')).toEqual(
      totalGamesMessage
    );
    expect(messagesAt(teamStatsSchema, { ...teamStats, wins: 17, losses: 1, ties: 0 }, '')).toEqual(
      totalGamesMessage
    );
  });

  it('checks the total even when a count is out of range', () => {
    const input = { ...teamStats, wins: -1, losses: 17, ties: 2 };
    expect(messagesAt(teamStatsSchema, input, 'wins')).toEqual(['Wins cannot be negative']);
    expect(messagesAt(teamStatsSchema, input, '')).toEqual(totalGamesMessage);
  });
});

describe('updateTeamStatsSchema', () => {
  it('requires the keys and nothing else', () => {
    const keys = { teamId: 'team-buf', seasonId: 'season-2026' };
    expect(updateTeamStatsSchema.parse(keys)).toEqual(keys);
    expect(updateTeamStatsSchema.parse({ ...keys, wins: 3 })).toEqual({ ...keys, wins: 3 });
    expect(messagesAt(updateTeamStatsSchema, { seasonId: 'season-2026' }, 'teamId')).not.toEqual(
      []
    );
    expect(messagesAt(updateTeamStatsSchema, { teamId: 'team-buf' }, 'seasonId')).not.toEqual([]);
    expect(messagesAt(updateTeamStatsSchema, { ...keys, teamId: '' }, 'teamId')).toEqual([
      'Team ID is required',
    ]);
  });

  it('checks each field it gets but not the season total', () => {
    const keys = { teamId: 'team-buf', seasonId: 'season-2026' };
    expect(messagesAt(updateTeamStatsSchema, { ...keys, wins: 18 }, 'wins')).toEqual([
      'Wins cannot exceed 17',
    ]);
    expect(updateTeamStatsSchema.parse({ ...keys, wins: 17, losses: 17 })).toEqual({
      ...keys,
      wins: 17,
      losses: 17,
    });
  });
});
