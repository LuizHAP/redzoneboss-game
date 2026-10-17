import { users, userSettings } from '@endzone/database/schema/users';

import type { ProfileUser } from './types';

export const profileUserColumns = {
  id: users.id,
  username: users.username,
  email: users.email,
  displayName: users.displayName,
  avatarUrl: users.avatarUrl,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
  lastLoginAt: users.lastLoginAt,
};

export const profileSettingsColumns = {
  theme: userSettings.theme,
  soundEnabled: userSettings.soundEnabled,
  notificationsEnabled: userSettings.notificationsEnabled,
  autoSaveEnabled: userSettings.autoSaveEnabled,
  difficultyLevel: userSettings.difficultyLevel,
  gameSpeed: userSettings.gameSpeed,
};

const toIso = (value: string): string => new Date(value).toISOString();

export function toProfileUser(row: ProfileUser): ProfileUser {
  return {
    ...row,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    lastLoginAt: row.lastLoginAt === null ? null : toIso(row.lastLoginAt),
  };
}
