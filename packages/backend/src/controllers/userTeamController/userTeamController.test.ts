/**
 * User Team Controller Tests
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import { getUserTeam, setUserTeam, createUser, getUserById } from './userTeamController';

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@endzone/database/schema/schema', () => ({
  users: { id: 'id' },
  teams: { id: 'id' },
}));

vi.mock('@/services/userSyncService', () => ({
  ensureLocalUser: vi.fn(),
  isUsernameAvailable: vi.fn(),
}));

import { getDatabase, initDatabase } from '@/db/connection';
import { ensureLocalUser } from '@/services/userSyncService';
import { createMockContext } from '@/tests/helpers/helpers';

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
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValue([
        { id: 'user-123', username: 'test', favoriteTeamId: null },
      ]);

      await getUserTeam(req, res);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should throw error when database not initialized', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
      });

      (getDatabase as Mock).mockReturnValue(null);

      await expect(getUserTeam(req, res)).rejects.toThrow('Database not initialized');
    });
  });

  describe('setUserTeam', () => {
    it('should set favorite team', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
        body: { teamId: 'team-1' },
      });

      (mockDb as { limit: Mock }).limit
        .mockResolvedValueOnce([{ id: 'user-123' }])
        .mockResolvedValueOnce([{ id: 'team-1' }]);

      await setUserTeam(req, res);

      expect(res._json).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });
  });

  describe('createUser', () => {
    it('should create new user', async () => {
      const { req, res } = createMockContext({
        body: {
          id: '6f1c2b3a-0000-4000-8000-000000000002',
          username: 'newuser',
          email: 'new@test.com',
        },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]); // username
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]); // id
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: '6f1c2b3a-0000-4000-8000-000000000002', username: 'newuser' },
      ]);

      await createUser(req, res);

      expect(res._status).toBeDefined();
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should return existing user if username exists', async () => {
      const { req, res } = createMockContext({
        body: {
          id: '6f1c2b3a-0000-4000-8000-000000000003',
          username: 'existing',
          email: 'existing@test.com',
        },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'user-1', username: 'existing' },
      ]);

      await createUser(req, res);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect((res._json as { data: { existed: boolean } }).data.existed).toBe(true);
    });
  });

  describe('getUserById', () => {
    it('should sync and return user', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-123' },
      });

      await getUserById(req, res);

      expect(ensureLocalUser).toHaveBeenCalledWith('user-123');
      expect((res._json as { success: boolean }).success).toBe(true);
    });

    it('should throw error when user not found', async () => {
      const { req, res } = createMockContext({
        params: { userId: 'user-999' },
      });

      (ensureLocalUser as Mock).mockResolvedValue({
        success: false,
        user: null,
        created: false,
        error: 'Not found',
      });

      await expect(getUserById(req, res)).rejects.toThrow('not found');
    });
  });
});
