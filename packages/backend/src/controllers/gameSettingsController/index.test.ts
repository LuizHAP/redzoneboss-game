/**
 * Game Settings Controller Tests
 *
 * Unit tests for game settings endpoints including franchise persistence.
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createMockContext } from '@/tests/helpers';

// Mock the database connection
vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

// Mock the schema
vi.mock('@/db/schema', () => ({
  gameSettings: { id: 'id', selectedFranchiseId: 'selected_franchise_id' },
  teams: { id: 'id', name: 'name', city: 'city' },
}));

// Import after mocking
import { getDatabase, initDatabase } from '@/db/connection';
import { GameSettingsController } from './';

const mockTeam = {
  id: 'team-test-1',
  name: 'Test Team',
  city: 'Test City',
  abbreviation: 'TT',
  conference: 'NFC',
  division: 'North',
  primaryColor: '#000000',
  secondaryColor: '#FFFFFF',
  logoUrl: null,
  stadiumId: 'stadium-1',
};

const mockSettings = {
  id: 'default',
  selectedFranchiseId: 'team-test-1',
  selectedFranchiseData: JSON.stringify(mockTeam),
  localStorageMigrated: true,
};

describe('GameSettingsController', () => {
  let dbMock: {
    select: Mock;
    from: Mock;
    where: Mock;
    limit: Mock;
    insert: Mock;
    values: Mock;
    update: Mock;
    set: Mock;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Create fresh mock database for each test
    dbMock = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
    };

    (getDatabase as Mock).mockReturnValue(dbMock);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  describe('getSettings', () => {
    it('should return empty settings when none exist and create default', async () => {
      const { req, res, next } = createMockContext();

      // First call: settings don't exist
      dbMock.limit.mockResolvedValueOnce([]);
      // After insert, settings exist
      dbMock.limit.mockResolvedValueOnce([
        {
          id: 'default',
          selectedFranchiseId: null,
          selectedFranchiseData: null,
          localStorageMigrated: false,
        },
      ]);

      await GameSettingsController.getSettings(req, res, next);

      expect(initDatabase).toHaveBeenCalled();
      expect(getDatabase).toHaveBeenCalled();
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          selectedFranchise: null;
          localStorageMigrated: boolean;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.selectedFranchise).toBeNull();
      expect(response.data.localStorageMigrated).toBe(false);
    });

    it('should return settings with selected franchise from cache', async () => {
      const { req, res, next } = createMockContext();

      dbMock.limit.mockResolvedValueOnce([mockSettings]);

      await GameSettingsController.getSettings(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          selectedFranchise: typeof mockTeam;
          localStorageMigrated: boolean;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.selectedFranchise).toEqual(mockTeam);
      expect(response.data.localStorageMigrated).toBe(true);
    });

    it('should call next with error when database is not initialized', async () => {
      const { req, res, next } = createMockContext();

      (getDatabase as Mock).mockReturnValue(null);

      await GameSettingsController.getSettings(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database not initialized');
    });
  });

  describe('getFranchise', () => {
    it('should return null when no franchise is selected', async () => {
      const { req, res, next } = createMockContext();

      dbMock.limit.mockResolvedValueOnce([]);

      await GameSettingsController.getFranchise(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: { selectedFranchise: null };
      };

      expect(response.success).toBe(true);
      expect(response.data.selectedFranchise).toBeNull();
    });

    it('should return franchise data from cache', async () => {
      const { req, res, next } = createMockContext();

      dbMock.limit.mockResolvedValueOnce([mockSettings]);

      await GameSettingsController.getFranchise(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: { selectedFranchise: typeof mockTeam };
      };

      expect(response.success).toBe(true);
      expect(response.data.selectedFranchise).toEqual(mockTeam);
    });
  });

  describe('setFranchise', () => {
    it('should require franchiseId', async () => {
      const { req, res, next } = createMockContext({
        body: {},
      });

      await GameSettingsController.setFranchise(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('franchiseId is required');
    });

    it('should fail for non-existent team', async () => {
      const { req, res, next } = createMockContext({
        body: { franchiseId: 'non-existent-team' },
      });

      dbMock.limit.mockResolvedValueOnce([]);

      await GameSettingsController.setFranchise(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });

    it('should call database methods when setting franchise', async () => {
      const { req, res, next } = createMockContext({
        body: { franchiseId: 'team-test-1' },
      });

      // Team exists
      dbMock.limit.mockResolvedValueOnce([mockTeam]);
      // Settings exist
      dbMock.limit.mockResolvedValueOnce([{ id: 'default' }]);

      await GameSettingsController.setFranchise(req, res, next);

      // Verify database methods were called
      expect(dbMock.select).toHaveBeenCalled();
      expect(dbMock.from).toHaveBeenCalled();
      expect(dbMock.where).toHaveBeenCalled();
      expect(dbMock.update).toHaveBeenCalled();
    });
  });

  describe('clearFranchise', () => {
    it('should clear selected franchise', async () => {
      const { req, res, next } = createMockContext();

      dbMock.where.mockResolvedValueOnce(undefined);

      await GameSettingsController.clearFranchise(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          message: string;
          selectedFranchise: null;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.selectedFranchise).toBeNull();
    });
  });

  describe('migrateFromLocalStorage', () => {
    it('should handle migration with no data', async () => {
      const { req, res, next } = createMockContext({
        body: {},
      });

      // Settings don't exist
      dbMock.limit.mockResolvedValueOnce([]);

      await GameSettingsController.migrateFromLocalStorage(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          message: string;
          migrated: boolean;
          hasFranchise: boolean;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.migrated).toBe(true);
      expect(response.data.hasFranchise).toBe(false);
    });

    it('should skip if already migrated', async () => {
      const { req, res, next } = createMockContext({
        body: { franchiseData: mockTeam },
      });

      // Settings exist with migration flag set
      dbMock.limit.mockResolvedValueOnce([
        {
          id: 'default',
          localStorageMigrated: true,
          selectedFranchiseId: 'team-test-1',
        },
      ]);

      await GameSettingsController.migrateFromLocalStorage(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          message: string;
          migrated: boolean;
          alreadyMigrated: boolean;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.alreadyMigrated).toBe(true);
    });

    it('should call database methods when migrating valid franchise data', async () => {
      const { req, res, next } = createMockContext({
        body: { franchiseData: mockTeam },
      });

      // Settings exist but not migrated
      dbMock.limit.mockResolvedValueOnce([
        {
          id: 'default',
          localStorageMigrated: false,
          selectedFranchiseId: null,
        },
      ]);
      // Team exists
      dbMock.limit.mockResolvedValueOnce([{ id: 'team-test-1' }]);

      await GameSettingsController.migrateFromLocalStorage(req, res, next);

      // Verify database methods were called
      expect(dbMock.select).toHaveBeenCalled();
      expect(dbMock.from).toHaveBeenCalled();
      expect(dbMock.where).toHaveBeenCalled();
      expect(dbMock.update).toHaveBeenCalled();
    });
  });

  describe('getMigrationStatus', () => {
    it('should return not migrated when no settings exist', async () => {
      const { req, res, next } = createMockContext();

      dbMock.limit.mockResolvedValueOnce([]);

      await GameSettingsController.getMigrationStatus(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          migrated: boolean;
          hasFranchise: boolean;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.migrated).toBe(false);
      expect(response.data.hasFranchise).toBe(false);
    });

    it('should return correct migration status', async () => {
      const { req, res, next } = createMockContext();

      dbMock.limit.mockResolvedValueOnce([
        {
          localStorageMigrated: true,
          hasSelectedFranchise: 'team-test-1',
        },
      ]);

      await GameSettingsController.getMigrationStatus(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          migrated: boolean;
          hasFranchise: boolean;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.migrated).toBe(true);
      expect(response.data.hasFranchise).toBe(true);
    });
  });
});
