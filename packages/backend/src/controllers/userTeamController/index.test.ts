/**
 * User Team Controller Tests
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createMockContext } from '@/tests/helpers';

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@/db/schema', () => ({
  users: { id: 'id' },
  teams: { id: 'id' },
}));

vi.mock('@/services/userSyncService', () => ({
  ensureLocalUser: vi.fn(),
  isUsernameAvailable: vi.fn(),
}));

import { getDatabase, initDatabase } from '@/db/connection';
import { ensureLocalUser } from '@/services/userSyncService';
import { UserTeamController } from './index';

describe('UserTeamController', () => {
  let mockDb: {
    select: Mock;
    from: Mock;
    where: Mock;
    leftJoin: Mock;
    limit: Mock;
    update: Mock;
    set: Mock;
    insert: Mock;
    values: Mock;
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
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
    };

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
    (ensureLocalUser as Mock).mockResolvedValue({
      success: true,
      user: { id: 'user-123', username: 'test' },
      created: false,
    });
  });

  describe('getUserTeam', () => {
    it('should return user without favorite team', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValue([
        { id: 'user-123', username: 'test', favoriteTeamId: null },
      ]);

      await UserTeamController.getUserTeam(req, res, next);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should handle database not initialized', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
      });

      (getDatabase as Mock).mockReturnValue(null);

      await UserTeamController.getUserTeam(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });

  describe('setUserTeam', () => {
    it('should set favorite team', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
        body: { teamId: 'team-1' },
      });

      (mockDb as { limit: Mock }).limit
        .mockResolvedValueOnce([{ id: 'user-123' }])
        .mockResolvedValueOnce([{ id: 'team-1' }]);

      await UserTeamController.setUserTeam(req, res, next);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });
  });

  describe('createUser', () => {
    it('should create new user', async () => {
      const { req, res, next } = createMockContext({
        body: { username: 'newuser', email: 'new@test.com' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'user-456', username: 'newuser' },
      ]);

      await UserTeamController.createUser(req, res, next);

      expect(res._status).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should return existing user if username exists', async () => {
      const { req, res, next } = createMockContext({
        body: { username: 'existing' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'user-1', username: 'existing' },
      ]);

      await UserTeamController.createUser(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect((res._json as { data: { existed: boolean } }).data.existed).toBe(true);
    });
  });

  describe('getUserById', () => {
    it('should sync and return user', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-123' },
      });

      await UserTeamController.getUserById(req, res, next);

      expect(ensureLocalUser).toHaveBeenCalledWith('user-123');
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should return error when user not found', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-999' },
      });

      (ensureLocalUser as Mock).mockResolvedValue({
        success: false,
        user: null,
        created: false,
        error: 'Not found',
      });

      await UserTeamController.getUserById(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });
});
