/**
 * User Profile Controller Tests
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import { getProfile, updateProfile, getSettings, updateSettings } from './userProfileController';

import { getDatabase, initDatabase } from '@/db/connection';
import {
  ensureLocalUser,
  ensureUserSettings,
  isUsernameAvailable,
} from '@/services/userSyncService';
import { createMockContext } from '@/tests/helpers/helpers';

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@endzone/database/schema/schema', () => ({
  users: { id: 'id' },
  userSettings: { userId: 'userId' },
}));

vi.mock('@/services/userSyncService', () => ({
  ensureLocalUser: vi.fn(),
  ensureUserSettings: vi.fn(),
  isUsernameAvailable: vi.fn(),
}));

describe('UserProfileController', () => {
  let mockDb: {
    select: Mock;
    from: Mock;
    where: Mock;
    leftJoin: Mock;
    limit: Mock;
    update: Mock;
    set: Mock;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      leftJoin: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
    };

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});

    (ensureLocalUser as Mock).mockResolvedValue({
      success: true,
      user: {
        id: 'user-123',
        username: 'test',
        createdAt: '2026-10-07 13:17:36.123456+00',
        updatedAt: '2026-10-07 13:17:36.123456+00',
        lastLoginAt: null,
      },
      created: false,
    });

    (ensureUserSettings as Mock).mockResolvedValue(true);
    (isUsernameAvailable as Mock).mockResolvedValue(true);
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        {
          id: 'user-123',
          username: 'test',
          createdAt: '2026-10-07 13:17:36.123456+00',
          updatedAt: '2026-10-07 13:17:36.123456+00',
          lastLoginAt: null,
        },
      ]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ theme: 'dark' }]);

      await getProfile(req, res);

      expect((res._json as { data: { user: { createdAt: string } } }).data.user.createdAt).toBe(
        '2026-10-07T13:17:36.123Z'
      );

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });
  });

  describe('updateProfile', () => {
    it('should update profile', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { displayName: 'New Name' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        {
          id: 'user-123',
          displayName: 'New Name',
          createdAt: '2026-10-07 13:17:36.123456+00',
          updatedAt: '2026-10-07 13:17:36.123456+00',
        },
      ]);

      await updateProfile(req, res);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should throw error when username is taken', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { username: 'taken' },
      });

      (isUsernameAvailable as Mock).mockResolvedValue(false);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await expect(updateProfile(req, res)).rejects.toThrow('already taken');
    });

    it('refuses a username the users table would reject', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { username: 'luiz.pansarini' },
      });

      (isUsernameAvailable as Mock).mockResolvedValue(true);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await expect(updateProfile(req, res)).rejects.toThrow(
        'A username has 3 to 20 letters, digits or underscores'
      );
    });
  });

  describe('getSettings', () => {
    it('should return settings', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { theme: 'dark', difficultyLevel: 'pro' },
      ]);

      await getSettings(req, res);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });
  });

  describe('updateSettings', () => {
    it('should update settings', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { theme: 'light' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'settings-1' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ theme: 'light' }]);

      await updateSettings(req, res);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should throw error when theme is invalid', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { theme: 'invalid' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await expect(updateSettings(req, res)).rejects.toThrow('Invalid theme');
    });

    it('should throw error when difficulty is invalid', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { difficultyLevel: 'invalid' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await expect(updateSettings(req, res)).rejects.toThrow('Invalid difficulty');
    });

    it('should throw error when gameSpeed is invalid', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { gameSpeed: 'invalid' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await expect(updateSettings(req, res)).rejects.toThrow('Invalid game speed');
    });
  });
});
