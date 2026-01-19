/**
 * Onboarding Controller Tests
 *
 * Unit tests for onboarding and tutorial progress endpoints.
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
  users: { id: 'id' },
  userSettings: {
    id: 'id',
    userId: 'userId',
    hasCompletedTutorial: 'hasCompletedTutorial',
    tutorialProgress: 'tutorialProgress',
    lastTutorialStep: 'lastTutorialStep',
    updatedAt: 'updatedAt',
  },
}));

// Mock error handlers
vi.mock('@/middleware/errorHandler', () => ({
  NotFoundError: (message: string) => {
    const error = new Error(message);
    error.name = 'NotFoundError';
    return error;
  },
  BadRequestError: (message: string) => {
    const error = new Error(message);
    error.name = 'BadRequestError';
    return error;
  },
}));

// Import after mocking
import { getDatabase, initDatabase } from '../../db/connection';
import { OnboardingController } from './';

describe('OnboardingController', () => {
  let mockDb: {
    select: Mock;
    from: Mock;
    where: Mock;
    limit: Mock;
    update: Mock;
    set: Mock;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Create fresh mock database for each test
    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
    };

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  describe('getOnboardingStatus', () => {
    it('should return onboarding status for existing user with settings', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockSettings = [
        {
          hasCompletedTutorial: false,
          tutorialProgress: JSON.stringify({ step1: true, step2: false }),
          lastTutorialStep: 'step1',
        },
      ];

      // First query for user, second for settings
      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockSettings);

      await OnboardingController.getOnboardingStatus(req, res, next);

      expect(initDatabase).toHaveBeenCalled();
      expect(getDatabase).toHaveBeenCalled();
      expect(mockDb.select).toHaveBeenCalled();
      expect(mockDb.from).toHaveBeenCalled();
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          userId: string;
          hasCompletedTutorial: boolean;
          tutorialProgress: { step1: boolean; step2: boolean };
          lastTutorialStep: string;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.userId).toBe('user-1');
      expect(response.data.hasCompletedTutorial).toBe(false);
      expect(response.data.tutorialProgress).toEqual({ step1: true, step2: false });
      expect(response.data.lastTutorialStep).toBe('step1');
    });

    it('should return default status when user exists but settings do not', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];

      // First query for user returns data, second for settings returns empty
      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce([]);

      await OnboardingController.getOnboardingStatus(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          userId: string;
          hasCompletedTutorial: boolean;
          tutorialProgress: null;
          lastTutorialStep: null;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.userId).toBe('user-1');
      expect(response.data.hasCompletedTutorial).toBe(false);
      expect(response.data.tutorialProgress).toBe(null);
      expect(response.data.lastTutorialStep).toBe(null);
    });

    it('should handle invalid JSON in tutorialProgress gracefully', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockSettings = [
        {
          hasCompletedTutorial: false,
          tutorialProgress: 'invalid-json{',
          lastTutorialStep: 'step1',
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockSettings);

      await OnboardingController.getOnboardingStatus(req, res, next);

      const response = res._json as {
        success: boolean;
        data: {
          tutorialProgress: null;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.tutorialProgress).toBe(null);
    });

    it('should return null for tutorialProgress when it is null', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockSettings = [
        {
          hasCompletedTutorial: true,
          tutorialProgress: null,
          lastTutorialStep: 'complete',
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockSettings);

      await OnboardingController.getOnboardingStatus(req, res, next);

      const response = res._json as {
        success: boolean;
        data: {
          tutorialProgress: null;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.tutorialProgress).toBe(null);
    });

    it('should call next with NotFoundError when user does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'non-existent' },
      });

      mockDb.limit.mockResolvedValue([]);

      await OnboardingController.getOnboardingStatus(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });

    it('should call next with error when database is not initialized', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      (getDatabase as Mock).mockReturnValue(null);

      await OnboardingController.getOnboardingStatus(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database not initialized');
    });

    it('should handle database errors gracefully', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const dbError = new Error('Database connection failed');
      mockDb.limit.mockRejectedValue(dbError);

      await OnboardingController.getOnboardingStatus(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database connection failed');
    });
  });

  describe('updateOnboardingProgress', () => {
    it('should update tutorial progress with object', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          tutorialProgress: { step1: true, step2: true },
          lastTutorialStep: 'step2',
        },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];
      const mockUpdatedSettings = [
        {
          hasCompletedTutorial: false,
          tutorialProgress: JSON.stringify({ step1: true, step2: true }),
          lastTutorialStep: 'step2',
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings)
        .mockResolvedValueOnce(mockUpdatedSettings);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalled();
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          message: string;
          userId: string;
          hasCompletedTutorial: boolean;
          tutorialProgress: { step1: boolean; step2: boolean };
          lastTutorialStep: string;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toBe('Onboarding progress updated successfully');
      expect(response.data.userId).toBe('user-1');
      expect(response.data.tutorialProgress).toEqual({ step1: true, step2: true });
      expect(response.data.lastTutorialStep).toBe('step2');
    });

    it('should update tutorial progress with JSON string', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          tutorialProgress: JSON.stringify({ step1: true }),
        },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];
      const mockUpdatedSettings = [
        {
          hasCompletedTutorial: false,
          tutorialProgress: JSON.stringify({ step1: true }),
          lastTutorialStep: null,
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings)
        .mockResolvedValueOnce(mockUpdatedSettings);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          tutorialProgress: { step1: boolean };
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.tutorialProgress).toEqual({ step1: true });
    });

    it('should update only lastTutorialStep when only that field is provided', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          lastTutorialStep: 'step3',
        },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];
      const mockUpdatedSettings = [
        {
          hasCompletedTutorial: false,
          tutorialProgress: null,
          lastTutorialStep: 'step3',
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings)
        .mockResolvedValueOnce(mockUpdatedSettings);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          lastTutorialStep: string;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.lastTutorialStep).toBe('step3');
    });

    it('should call next with BadRequestError when no fields provided', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {},
      });

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('At least one field');
    });

    it('should call next with BadRequestError when tutorialProgress is invalid JSON string', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          tutorialProgress: 'invalid-json{',
        },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('valid JSON');
    });

    it('should call next with BadRequestError when tutorialProgress is not object or string', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          tutorialProgress: 123,
        },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('object or JSON string');
    });

    it('should call next with BadRequestError when lastTutorialStep is not a string', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          lastTutorialStep: 123,
        },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('must be a string');
    });

    it('should call next with NotFoundError when user does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'non-existent' },
        body: {
          lastTutorialStep: 'step1',
        },
      });

      mockDb.limit.mockResolvedValue([]);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });

    it('should call next with NotFoundError when user settings do not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          lastTutorialStep: 'step1',
        },
      });

      const mockUser = [{ id: 'user-1' }];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce([]);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('Settings for user');
    });

    it('should call next with error when database is not initialized', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          lastTutorialStep: 'step1',
        },
      });

      (getDatabase as Mock).mockReturnValue(null);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database not initialized');
    });

    it('should handle database errors gracefully', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
        body: {
          lastTutorialStep: 'step1',
        },
      });

      const dbError = new Error('Database update failed');
      mockDb.limit.mockRejectedValue(dbError);

      await OnboardingController.updateOnboardingProgress(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database update failed');
    });
  });

  describe('completeOnboarding', () => {
    it('should mark tutorial as complete successfully', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];
      const mockUpdatedSettings = [
        {
          hasCompletedTutorial: true,
          tutorialProgress: JSON.stringify({ step1: true, step2: true }),
          lastTutorialStep: 'complete',
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings)
        .mockResolvedValueOnce(mockUpdatedSettings);

      await OnboardingController.completeOnboarding(req, res, next);

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalled();
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          message: string;
          userId: string;
          hasCompletedTutorial: boolean;
          tutorialProgress: { step1: boolean; step2: boolean };
          lastTutorialStep: string;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toBe('Tutorial marked as complete');
      expect(response.data.userId).toBe('user-1');
      expect(response.data.hasCompletedTutorial).toBe(true);
      expect(response.data.tutorialProgress).toEqual({ step1: true, step2: true });
      expect(response.data.lastTutorialStep).toBe('complete');
    });

    it('should handle null tutorialProgress when completing', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];
      const mockExistingSettings = [{ id: 'settings-1' }];
      const mockUpdatedSettings = [
        {
          hasCompletedTutorial: true,
          tutorialProgress: null,
          lastTutorialStep: null,
        },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockExistingSettings)
        .mockResolvedValueOnce(mockUpdatedSettings);

      await OnboardingController.completeOnboarding(req, res, next);

      const response = res._json as {
        success: boolean;
        data: {
          tutorialProgress: null;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.tutorialProgress).toBe(null);
    });

    it('should call next with NotFoundError when user does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'non-existent' },
      });

      mockDb.limit.mockResolvedValue([]);

      await OnboardingController.completeOnboarding(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });

    it('should call next with NotFoundError when user settings do not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const mockUser = [{ id: 'user-1' }];

      mockDb.limit
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce([]);

      await OnboardingController.completeOnboarding(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('Settings for user');
    });

    it('should call next with error when database is not initialized', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      (getDatabase as Mock).mockReturnValue(null);

      await OnboardingController.completeOnboarding(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database not initialized');
    });

    it('should handle database errors gracefully', async () => {
      const { req, res, next } = createMockContext({
        params: { userId: 'user-1' },
      });

      const dbError = new Error('Database update failed');
      mockDb.limit.mockRejectedValue(dbError);

      await OnboardingController.completeOnboarding(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database update failed');
    });
  });
});
