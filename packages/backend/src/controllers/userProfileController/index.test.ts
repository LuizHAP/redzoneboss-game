/**
 * User Profile Controller Tests
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createMockContext } from '@/tests/helpers';

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@/db/schema', () => ({
  users: { id: 'id' },
  userSettings: { userId: 'userId' },
}));

vi.mock('@/services/userSyncService', () => ({
  ensureLocalUser: vi.fn(),
  ensureUserSettings: vi.fn(),
  isUsernameAvailable: vi.fn(),
}));

import { getDatabase, initDatabase } from '@/db/connection';
import {
  ensureLocalUser,
  ensureUserSettings,
  isUsernameAvailable,
} from '@/services/userSyncService';
import { UserProfileController } from './index';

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
      user: { id: 'user-123', username: 'test' },
      created: false,
    });

    (ensureUserSettings as Mock).mockResolvedValue(true);
    (isUsernameAvailable as Mock).mockResolvedValue(true);
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'user-123', username: 'test' },
      ]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ theme: 'dark' }]);

      await UserProfileController.getProfile(req, res, next);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });
  });

  describe('updateProfile', () => {
    it('should update profile', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { displayName: 'New Name' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'user-123', displayName: 'New Name' },
      ]);

      await UserProfileController.updateProfile(req, res, next);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should validate username availability', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { username: 'taken' },
      });

      (isUsernameAvailable as Mock).mockResolvedValue(false);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await UserProfileController.updateProfile(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });

  describe('getSettings', () => {
    it('should return settings', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { theme: 'dark', difficultyLevel: 'pro' },
      ]);

      await UserProfileController.getSettings(req, res, next);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });
  });

  describe('updateSettings', () => {
    it('should update settings', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { theme: 'light' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'settings-1' }]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ theme: 'light' }]);

      await UserProfileController.updateSettings(req, res, next);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should validate theme', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { theme: 'invalid' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await UserProfileController.updateSettings(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });

    it('should validate difficulty', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { difficultyLevel: 'invalid' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await UserProfileController.updateSettings(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });

    it('should validate gameSpeed', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { gameSpeed: 'invalid' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      await UserProfileController.updateSettings(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });
});
