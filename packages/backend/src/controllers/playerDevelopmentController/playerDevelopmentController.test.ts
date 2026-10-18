/**
 * Player Development Controller Tests
 *
 * Unit tests for the player development endpoints.
 */

import { playerDevelopmentService } from '@endzone/league/services/playerDevelopment/playerDevelopment';
import type { DevelopmentResult } from '@endzone/league/services/playerDevelopment/types';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { PlayerDevelopmentController } from './playerDevelopmentController';

import { createMockContext } from '@/tests/helpers/helpers';

const database = vi.hoisted(() => ({ name: 'test database' }));
vi.mock('@/db/connection', () => ({ requireDatabase: () => database }));

// Mock the services
vi.mock('@endzone/league/services/playerDevelopment/playerDevelopment', () => ({
  playerDevelopmentService: {
    processAllPlayersSeasonDevelopment: vi.fn(),
    applyAgingEffects: vi.fn(),
    getPlayerDevelopmentHistory: vi.fn(),
  },
}));

describe('PlayerDevelopmentController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('processSeasonDevelopment', () => {
    it('should process season development successfully', async () => {
      const mockSummary = {
        seasonId: 'season-1',
        playersProcessed: 100,
        playersImproved: 45,
        playersDeclined: 20,
        playersStagnant: 35,
        results: [],
      };

      vi.mocked(playerDevelopmentService.processAllPlayersSeasonDevelopment).mockResolvedValue(
        mockSummary
      );

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerDevelopmentController.processSeasonDevelopment(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: typeof mockSummary;
      };

      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockSummary);
      expect(playerDevelopmentService.processAllPlayersSeasonDevelopment).toHaveBeenCalledWith(
        database,
        'season-1'
      );
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Development processing failed');
      vi.mocked(playerDevelopmentService.processAllPlayersSeasonDevelopment).mockRejectedValue(
        mockError
      );

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerDevelopmentController.processSeasonDevelopment(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });

    it('should handle database errors', async () => {
      const mockError = new Error('Database not initialized');
      vi.mocked(playerDevelopmentService.processAllPlayersSeasonDevelopment).mockRejectedValue(
        mockError
      );

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerDevelopmentController.processSeasonDevelopment(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('applyAgingEffects', () => {
    it('should apply aging effects successfully', async () => {
      vi.mocked(playerDevelopmentService.applyAgingEffects).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerDevelopmentController.applyAgingEffects(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        message: string;
      };

      expect(response.success).toBe(true);
      expect(response.message).toBe('Aging effects applied successfully');
      expect(playerDevelopmentService.applyAgingEffects).toHaveBeenCalledWith(database);
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Failed to apply aging effects');
      vi.mocked(playerDevelopmentService.applyAgingEffects).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerDevelopmentController.applyAgingEffects(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('getPlayerDevelopmentHistory', () => {
    it('should get player development history successfully', async () => {
      const mockHistory = [
        {
          playerId: 'player-1',
          playerName: 'Tom Brady',
          position: 'QB',
          oldOVR: 85,
          newOVR: 88,
          ovrChange: 3,
          performanceRating: 95,
          gamesPlayed: 17,
          reason: 'Season 2023',
        },
        {
          playerId: 'player-1',
          playerName: 'Tom Brady',
          position: 'QB',
          oldOVR: 88,
          newOVR: 90,
          ovrChange: 2,
          performanceRating: 92,
          gamesPlayed: 17,
          reason: 'Season 2024',
        },
      ];

      vi.mocked(playerDevelopmentService.getPlayerDevelopmentHistory).mockResolvedValue(
        mockHistory
      );

      const { req, res } = createMockContext({
        params: { playerId: 'player-1' },
        query: { seasons: '2023,2024' },
      });

      await PlayerDevelopmentController.getPlayerDevelopmentHistory(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: typeof mockHistory;
      };

      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockHistory);
      expect(playerDevelopmentService.getPlayerDevelopmentHistory).toHaveBeenCalledWith(
        database,
        'player-1',
        ['2023', '2024']
      );
    });

    it('should handle empty seasons query parameter', async () => {
      const mockHistory = [] as DevelopmentResult[];
      vi.mocked(playerDevelopmentService.getPlayerDevelopmentHistory).mockResolvedValue(
        mockHistory
      );

      const { req, res } = createMockContext({
        params: { playerId: 'player-1' },
      });

      await PlayerDevelopmentController.getPlayerDevelopmentHistory(req, res, vi.fn());

      expect(playerDevelopmentService.getPlayerDevelopmentHistory).toHaveBeenCalledWith(
        database,
        'player-1',
        []
      );
    });

    it('should handle single season', async () => {
      const mockHistory = [
        {
          playerId: 'player-1',
          playerName: 'Tom Brady',
          position: 'QB',
          oldOVR: 85,
          newOVR: 88,
          ovrChange: 3,
          performanceRating: 95,
          gamesPlayed: 17,
          reason: 'Season 2023',
        },
      ];

      vi.mocked(playerDevelopmentService.getPlayerDevelopmentHistory).mockResolvedValue(
        mockHistory
      );

      const { req, res } = createMockContext({
        params: { playerId: 'player-1' },
        query: { seasons: '2023' },
      });

      await PlayerDevelopmentController.getPlayerDevelopmentHistory(req, res, vi.fn());

      expect(playerDevelopmentService.getPlayerDevelopmentHistory).toHaveBeenCalledWith(
        database,
        'player-1',
        ['2023']
      );
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Player not found');
      vi.mocked(playerDevelopmentService.getPlayerDevelopmentHistory).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { playerId: 'player-1' },
        query: { seasons: '2023' },
      });

      await PlayerDevelopmentController.getPlayerDevelopmentHistory(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });

    it('should return empty array when no history found', async () => {
      const mockHistory = [] as DevelopmentResult[];
      vi.mocked(playerDevelopmentService.getPlayerDevelopmentHistory).mockResolvedValue(
        mockHistory
      );

      const { req, res } = createMockContext({
        params: { playerId: 'player-1' },
        query: { seasons: '2023' },
      });

      await PlayerDevelopmentController.getPlayerDevelopmentHistory(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: typeof mockHistory;
      };

      expect(response.success).toBe(true);
      expect(response.data).toEqual([]);
    });
  });
});
