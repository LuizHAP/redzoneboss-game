/**
 * User Sync Service Tests
 *
 * Unit tests for user synchronization between Supabase and local database.
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import {
  syncUserFromSupabase,
  ensureLocalUser,
  ensureUserSettings,
  isUsernameAvailable,
} from './userSyncService';

// Mock the database connection
vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: vi.fn(() => false),
  getSupabaseAdminClient: vi.fn(),
}));

// Mock the schema
vi.mock('@/db/schema/schema', () => ({
  users: { id: 'id', username: 'username' },
  userSettings: { userId: 'userId' },
}));

import { getDatabase, initDatabase } from '@/db/connection';

describe('UserSyncService', () => {
  let mockDb:
    | {
        select: Mock;
        from: Mock;
        where: Mock;
        limit: Mock;
        insert: Mock;
        values: Mock;
        update: Mock;
        set: Mock;
        onConflictDoUpdate: Mock;
        run: Mock;
      }
    | undefined;

  beforeEach(() => {
    vi.clearAllMocks();

    // Create fresh mock database for each test with proper chaining
    const createMockDb = () => {
      const mock = {
        select: vi.fn(),
        from: vi.fn(),
        where: vi.fn(),
        limit: vi.fn(),
        insert: vi.fn(),
        values: vi.fn(),
        update: vi.fn(),
        set: vi.fn(),
        onConflictDoUpdate: vi.fn(),
        run: vi.fn(),
      };

      // Make all methods return the mock for chaining
      mock.select.mockReturnValue(mock);
      mock.from.mockReturnValue(mock);
      mock.where.mockReturnValue(mock);
      mock.limit.mockReturnValue(mock);
      mock.insert.mockReturnValue(mock);
      mock.values.mockReturnValue(mock);
      mock.update.mockReturnValue(mock);
      mock.set.mockReturnValue(mock);
      mock.onConflictDoUpdate.mockReturnValue(mock);
      mock.run.mockResolvedValue(undefined);

      return mock;
    };

    mockDb = createMockDb();

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  describe('syncUserFromSupabase', () => {
    it('should return error when database is not initialized', async () => {
      (getDatabase as Mock).mockReturnValue(null);

      const result = await syncUserFromSupabase('user-123');

      expect(result.success).toBe(false);
      expect(result.user).toBeNull();
      expect(result.error).toBe('Database not initialized');
    });

    it('should return existing user when found', async () => {
      const existingUser = {
        id: 'user-123',
        username: 'testuser',
        email: 'test@example.com',
        displayName: 'Test User',
        avatarUrl: null,
        favoriteTeamId: null,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        lastLoginAt: '2024-01-01T00:00:00.000Z',
      };

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([existingUser]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { ...existingUser, lastLoginAt: expect.any(String) },
      ]);

      const result = await syncUserFromSupabase('user-123');

      expect(result.success).toBe(true);
      expect(result.created).toBe(false);
      expect(result.user).toBeDefined();
      expect(result.user?.id).toBe('user-123');
    });

    it('should create new user when not found', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]); // username check
      (mockDb as { run: Mock }).run.mockResolvedValue(undefined);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        {
          id: 'user-123',
          username: 'testuser',
          email: 'test@example.com',
          displayName: null,
          avatarUrl: null,
          favoriteTeamId: null,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
          lastLoginAt: expect.any(String),
        },
      ]);

      const result = await syncUserFromSupabase('user-123');

      expect(result.success).toBe(true);
      expect(result.created).toBe(true);
      expect(result.user).toBeDefined();
    });

    it('should generate username when no email provided', async () => {
      // First call: check existing user (not found)
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);
      // Second call: check username availability (not exists)
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);
      // Insert user
      (mockDb as { run: Mock }).run.mockResolvedValue(undefined);
      // Third call: fetch created user
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        {
          id: 'user-123',
          username: 'user_abc12345', // This will be generated randomly
          email: null,
          displayName: null,
          avatarUrl: null,
          favoriteTeamId: null,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          lastLoginAt: '2024-01-01T00:00:00.000Z',
        },
      ]);

      const result = await syncUserFromSupabase('user-123');

      expect(result.success).toBe(true);
      expect(result.user?.username).toBeDefined();
      expect(result.user?.username).toMatch(/^user_/);
    });

    it('should handle errors gracefully', async () => {
      const dbError = new Error('Database error');
      (mockDb as { limit: Mock }).limit.mockRejectedValue(dbError);

      const result = await syncUserFromSupabase('user-123');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('ensureLocalUser', () => {
    it('should return existing user', async () => {
      const existingUser = {
        id: 'user-123',
        username: 'testuser',
        email: 'test@example.com',
        displayName: 'Test User',
        avatarUrl: null,
        favoriteTeamId: null,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        lastLoginAt: '2024-01-01T00:00:00.000Z',
      };

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([existingUser]);

      const result = await ensureLocalUser('user-123');

      expect(result.success).toBe(true);
      expect(result.created).toBe(false);
      expect(result.user).toBeDefined();
    });

    it('should return error when database is not initialized', async () => {
      (getDatabase as Mock).mockReturnValue(null);

      const result = await ensureLocalUser('user-123');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Database not initialized');
    });

    it('should create user with provided options', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]); // username check
      (mockDb as { run: Mock }).run.mockResolvedValue(undefined);
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        {
          id: 'user-123',
          username: 'newuser',
          email: 'new@example.com',
          displayName: 'New User',
          avatarUrl: null,
          favoriteTeamId: null,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
          lastLoginAt: expect.any(String),
        },
      ]);

      const result = await ensureLocalUser('user-123', {
        username: 'newuser',
        email: 'new@example.com',
        displayName: 'New User',
      });

      expect(result.success).toBe(true);
      expect(result.created).toBe(true);
      expect(result.user?.username).toBe('newuser');
    });

    it('should handle errors', async () => {
      const dbError = new Error('Database error');
      (mockDb as { limit: Mock }).limit.mockRejectedValue(dbError);

      const result = await ensureLocalUser('user-123');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('ensureUserSettings', () => {
    it('should return true when settings already exist', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'settings-1' }]);

      const result = await ensureUserSettings('user-123');

      expect(result).toBe(true);
    });

    it('should return false when database is not initialized', async () => {
      (getDatabase as Mock).mockReturnValue(null);

      const result = await ensureUserSettings('user-123');

      expect(result).toBe(false);
    });

    it('should create default settings when none exist', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);
      (mockDb as { run: Mock }).run.mockResolvedValue(undefined);

      const result = await ensureUserSettings('user-123');

      expect(result).toBe(true);
      expect((mockDb as { insert: Mock }).insert).toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      const dbError = new Error('Database error');
      (mockDb as { limit: Mock }).limit.mockRejectedValue(dbError);

      const result = await ensureUserSettings('user-123');

      expect(result).toBe(false);
    });
  });

  describe('isUsernameAvailable', () => {
    it('should return true when username is available', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      const result = await isUsernameAvailable('newuser');

      expect(result).toBe(true);
    });

    it('should return false when username is taken', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-1' }]);

      const result = await isUsernameAvailable('existinguser');

      expect(result).toBe(false);
    });

    it('should return true for existing user when excluded', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-123' }]);

      const result = await isUsernameAvailable('myuser', 'user-123');

      expect(result).toBe(true);
    });

    it('should return false for different user', async () => {
      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'user-456' }]);

      const result = await isUsernameAvailable('myuser', 'user-123');

      expect(result).toBe(false);
    });

    it('should return false when database is not initialized', async () => {
      (getDatabase as Mock).mockReturnValue(null);

      const result = await isUsernameAvailable('testuser');

      expect(result).toBe(false);
    });

    it('should handle errors gracefully', async () => {
      const dbError = new Error('Database error');
      (mockDb as { limit: Mock }).limit.mockRejectedValue(dbError);

      const result = await isUsernameAvailable('testuser');

      expect(result).toBe(false);
    });
  });
});
