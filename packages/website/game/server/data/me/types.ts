import type { DifficultyLevel, GameSpeed, Theme } from '@endzone/shared/schemas';

import type { TeamSummary } from '@game/server/data/league/types';

export interface ProfileSettings {
  theme: Theme;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  autoSaveEnabled: boolean;
  difficultyLevel: DifficultyLevel;
  gameSpeed: GameSpeed;
}

export interface ProfileUser {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface Profile {
  user: ProfileUser;
  favoriteTeam: TeamSummary | null;
  settings: ProfileSettings | null;
  rankingVisible: boolean;
}
