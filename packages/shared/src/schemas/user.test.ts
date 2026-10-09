import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  createSavedGameSchema,
  createUserSchema,
  createUserSettingsSchema,
  savedGameSchema,
  updateSavedGameSchema,
  updateUserSchema,
  updateUserSettingsSchema,
  userSchema,
  userSettingsSchema,
} from './user';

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

const user = {
  id: 'user-1',
  username: 'josh_allen17',
  email: 'josh@example.com',
  displayName: 'Josh',
  avatarUrl: 'https://example.com/josh.png',
  favoriteTeamId: 'team-buf',
  lastLoginAt: '2026-10-09T12:00:00Z',
};

const settings = {
  id: 'settings-1',
  userId: 'user-1',
  theme: 'dark',
  soundEnabled: true,
  notificationsEnabled: false,
  autoSaveEnabled: true,
  difficultyLevel: 'pro',
  gameSpeed: 'normal',
};

const savedGame = {
  id: 'save-1',
  userId: 'user-1',
  name: 'Week 5',
  description: 'Before the bye',
  gameState: '{"week":5}',
  seasonId: 'season-2026',
  currentWeek: 5,
};

const usernameTooShort = 'Username must be at least 3 characters';
const usernameCharacters = 'Username can only contain letters, numbers, and underscores';
const emailMessage = ['Invalid email address'];
const avatarUrlMessage = ['Avatar URL must be a valid URL'];
const themeMessage = ['Theme must be light, dark, or system'];
const difficultyMessage = ['Invalid difficulty level'];
const gameSpeedMessage = ['Game speed must be slow, normal, or fast'];

const userCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', 7, 'rejected'],
  ['id', '', ['User ID is required']],
  ['username', MISSING, 'rejected'],
  ['username', null, 'rejected'],
  ['username', 7, 'rejected'],
  ['username', '', [usernameTooShort, usernameCharacters]],
  ['username', 'ab', [usernameTooShort]],
  ['username', 'a!', [usernameTooShort, usernameCharacters]],
  ['username', 'A_1', 'accepted'],
  ['username', 'a'.repeat(30), 'accepted'],
  ['username', 'a'.repeat(31), ['Username must be 30 characters or less']],
  ['username', 'josh allen', [usernameCharacters]],
  ['username', 'josh-allen', [usernameCharacters]],
  ['username', 'jösh', [usernameCharacters]],
  ['email', MISSING, 'accepted'],
  ['email', null, 'accepted'],
  ['email', 7, 'rejected'],
  ['email', '', emailMessage],
  ['email', 'not-an-email', emailMessage],
  ['email', 'a@b', emailMessage],
  ['email', 'josh@', emailMessage],
  ['email', '@example.com', emailMessage],
  ['email', 'josh.allen+bills@example.co.uk', 'accepted'],
  ['displayName', MISSING, 'accepted'],
  ['displayName', null, 'accepted'],
  ['displayName', 7, 'rejected'],
  ['displayName', '', 'rejected'],
  ['displayName', 'a'.repeat(50), 'accepted'],
  ['displayName', 'a'.repeat(51), ['Display name must be 50 characters or less']],
  ['avatarUrl', MISSING, 'accepted'],
  ['avatarUrl', null, 'accepted'],
  ['avatarUrl', 7, 'rejected'],
  ['avatarUrl', '', avatarUrlMessage],
  ['avatarUrl', 'josh.png', avatarUrlMessage],
  ['avatarUrl', 'not a url', avatarUrlMessage],
  ['favoriteTeamId', MISSING, 'accepted'],
  ['favoriteTeamId', null, 'accepted'],
  ['favoriteTeamId', '', 'rejected'],
  ['lastLoginAt', MISSING, 'accepted'],
  ['lastLoginAt', null, 'accepted'],
  ['lastLoginAt', '', 'rejected'],
  ['lastLoginAt', '2026-10-09', 'rejected'],
  ['lastLoginAt', '2026-10-09T12:00:00+00:00', 'rejected'],
  ['lastLoginAt', '2026-10-09T12:00:00.5Z', 'accepted'],
];

const settingsCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', '', ['Settings ID is required']],
  ['userId', MISSING, 'rejected'],
  ['userId', null, 'rejected'],
  ['userId', '', ['User ID is required']],
  ['theme', MISSING, themeMessage],
  ['theme', null, themeMessage],
  ['theme', 1, themeMessage],
  ['theme', 'Dark', themeMessage],
  ['theme', 'blue', themeMessage],
  ['theme', 'light', 'accepted'],
  ['theme', 'system', 'accepted'],
  ...['soundEnabled', 'notificationsEnabled', 'autoSaveEnabled'].flatMap((flag): FieldCase[] => [
    [flag, MISSING, 'rejected'],
    [flag, null, 'rejected'],
    [flag, 'true', 'rejected'],
    [flag, 1, 'rejected'],
    [flag, false, 'accepted'],
    [flag, true, 'accepted'],
  ]),
  ['difficultyLevel', MISSING, difficultyMessage],
  ['difficultyLevel', null, difficultyMessage],
  ['difficultyLevel', 'hall_of_fame', difficultyMessage],
  ['difficultyLevel', 'rookie', 'accepted'],
  ['difficultyLevel', 'all_pro', 'accepted'],
  ['difficultyLevel', 'all_madden', 'accepted'],
  ['gameSpeed', MISSING, gameSpeedMessage],
  ['gameSpeed', null, gameSpeedMessage],
  ['gameSpeed', 'instant', gameSpeedMessage],
  ['gameSpeed', 'slow', 'accepted'],
  ['gameSpeed', 'fast', 'accepted'],
];

const savedGameCases: FieldCase[] = [
  ['id', MISSING, 'rejected'],
  ['id', null, 'rejected'],
  ['id', '', ['Saved game ID is required']],
  ['userId', MISSING, 'rejected'],
  ['userId', '', ['User ID is required']],
  ['name', MISSING, 'rejected'],
  ['name', null, 'rejected'],
  ['name', '', ['Save name is required']],
  ['name', 'a'.repeat(100), 'accepted'],
  ['name', 'a'.repeat(101), ['Save name must be 100 characters or less']],
  ['description', MISSING, 'accepted'],
  ['description', null, 'accepted'],
  ['description', 7, 'rejected'],
  ['description', '', 'accepted'],
  ['description', 'a'.repeat(500), 'accepted'],
  ['description', 'a'.repeat(501), ['Description must be 500 characters or less']],
  ['gameState', MISSING, 'rejected'],
  ['gameState', null, 'rejected'],
  ['gameState', '', ['Game state is required']],
  ['gameState', 'not json', 'accepted'],
  ['seasonId', MISSING, 'accepted'],
  ['seasonId', null, 'accepted'],
  ['seasonId', '', 'rejected'],
  ['currentWeek', MISSING, 'accepted'],
  ['currentWeek', null, 'accepted'],
  ['currentWeek', '5', 'rejected'],
  ['currentWeek', -1, 'rejected'],
  ['currentWeek', 0, 'accepted'],
  ['currentWeek', 22, 'accepted'],
  ['currentWeek', 23, 'rejected'],
  ['currentWeek', 5.5, 'rejected'],
];

describe('userSchema', () => {
  it('returns a valid user without unknown keys', () => {
    expect(userSchema.parse({ ...user, extra: true })).toEqual(user);
  });

  it.each(userCases)('%s = %o', (field, value, expected) => {
    checkField(userSchema, user, [field, value, expected]);
  });
});

describe('createUserSchema and updateUserSchema', () => {
  const { id: _id, lastLoginAt: _lastLoginAt, ...newUser } = user;

  it('creates a user without the id and the last login', () => {
    expect(createUserSchema.parse(user)).toEqual(newUser);
    expect(createUserSchema.parse({ username: 'rookie' })).toEqual({ username: 'rookie' });
    expect(messagesAt(createUserSchema, { username: 'ab' }, 'username')).toEqual([
      usernameTooShort,
    ]);
  });

  it('updates any subset of fields and drops the id', () => {
    expect(updateUserSchema.parse({})).toEqual({});
    expect(updateUserSchema.parse({ id: 'user-2', displayName: 'Josh A.' })).toEqual({
      displayName: 'Josh A.',
    });
    expect(updateUserSchema.parse({ email: null })).toEqual({ email: null });
    expect(messagesAt(updateUserSchema, { email: 'not-an-email' }, 'email')).toEqual(emailMessage);
    expect(messagesAt(updateUserSchema, { username: 'josh allen' }, 'username')).toEqual([
      usernameCharacters,
    ]);
  });
});

describe('userSettingsSchema', () => {
  it('returns valid settings without unknown keys', () => {
    expect(userSettingsSchema.parse({ ...settings, extra: true })).toEqual(settings);
  });

  it.each(settingsCases)('%s = %o', (field, value, expected) => {
    checkField(userSettingsSchema, settings, [field, value, expected]);
  });
});

describe('createUserSettingsSchema and updateUserSettingsSchema', () => {
  const { id: _id, ...newSettings } = settings;

  it('creates settings without their id', () => {
    expect(createUserSettingsSchema.parse(settings)).toEqual(newSettings);
    expect(
      messagesAt(createUserSettingsSchema, { ...newSettings, gameSpeed: 'instant' }, 'gameSpeed')
    ).toEqual(gameSpeedMessage);
  });

  it('requires the user and checks each field it gets', () => {
    expect(updateUserSettingsSchema.parse({ userId: 'user-1' })).toEqual({ userId: 'user-1' });
    expect(
      updateUserSettingsSchema.parse({ id: 'settings-1', userId: 'user-1', gameSpeed: 'fast' })
    ).toEqual({ id: 'settings-1', userId: 'user-1', gameSpeed: 'fast' });
    expect(messagesAt(updateUserSettingsSchema, { theme: 'dark' }, 'userId')).not.toEqual([]);
    expect(messagesAt(updateUserSettingsSchema, { userId: '' }, 'userId')).toEqual([
      'User ID is required',
    ]);
    expect(
      messagesAt(updateUserSettingsSchema, { userId: 'user-1', theme: 'blue' }, 'theme')
    ).toEqual(themeMessage);
    expect(
      messagesAt(
        updateUserSettingsSchema,
        { userId: 'user-1', difficultyLevel: 'easy' },
        'difficultyLevel'
      )
    ).toEqual(difficultyMessage);
  });
});

describe('savedGameSchema', () => {
  it('returns a valid saved game without unknown keys', () => {
    expect(savedGameSchema.parse({ ...savedGame, extra: true })).toEqual(savedGame);
  });

  it.each(savedGameCases)('%s = %o', (field, value, expected) => {
    checkField(savedGameSchema, savedGame, [field, value, expected]);
  });
});

describe('createSavedGameSchema and updateSavedGameSchema', () => {
  const { id: _id, ...newSavedGame } = savedGame;

  it('creates a saved game without its id', () => {
    expect(createSavedGameSchema.parse(savedGame)).toEqual(newSavedGame);
    expect(messagesAt(createSavedGameSchema, { ...newSavedGame, name: '' }, 'name')).toEqual([
      'Save name is required',
    ]);
  });

  it('requires the id and the user and checks each field it gets', () => {
    const keys = { id: 'save-1', userId: 'user-1' };
    expect(updateSavedGameSchema.parse(keys)).toEqual(keys);
    expect(updateSavedGameSchema.parse({ ...keys, name: 'Week 6' })).toEqual({
      ...keys,
      name: 'Week 6',
    });
    expect(messagesAt(updateSavedGameSchema, { userId: 'user-1' }, 'id')).not.toEqual([]);
    expect(messagesAt(updateSavedGameSchema, { id: 'save-1' }, 'userId')).not.toEqual([]);
    expect(messagesAt(updateSavedGameSchema, { ...keys, gameState: '' }, 'gameState')).toEqual([
      'Game state is required',
    ]);
    expect(
      messagesAt(updateSavedGameSchema, { ...keys, currentWeek: 23 }, 'currentWeek')
    ).not.toEqual([]);
  });
});
