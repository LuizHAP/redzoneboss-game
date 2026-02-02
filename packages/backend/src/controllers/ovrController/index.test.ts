/**
 * OVR Controller Tests
 *
 * Unit tests for overall rating calculation endpoints.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockContext } from '@/tests/helpers';
import {
  calculateOVR,
  getAttributeImportance,
  calculateMatchup,
  sortDepthChart,
  analyzeDepthChart,
  processSeasonDevelopment,
  predictDevelopment,
  calculatePotential,
} from './index';

// Mock the services
vi.mock('@/services/playerOverallRating', () => ({
  playerOVRService: {
    calculateOVRWithBreakdown: vi.fn(),
    getAttributeImportance: vi.fn(),
  },
}));

vi.mock('@/services/playerMatchup', () => ({
  playerMatchupService: {
    analyzeMatchup: vi.fn(),
  },
}));

vi.mock('@/services/depthChart', () => ({
  depthChartService: {
    sortByOVR: vi.fn(),
    analyzeDepthChart: vi.fn(),
  },
}));

vi.mock('@/services/playerDevelopment', () => ({
  playerDevelopmentService: {
    processSeasonDevelopment: vi.fn(),
    predictDevelopment: vi.fn(),
    calculatePotential: vi.fn(),
  },
}));

import { playerOVRService } from '@/services/playerOverallRating';
import { playerMatchupService } from '@/services/playerMatchup';
import { depthChartService } from '@/services/depthChart';
import { playerDevelopmentService } from '@/services/playerDevelopment';

describe('ovrController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateOVR', () => {
    it('should calculate OVR successfully', async () => {
      const { req, res } = createMockContext({
        body: {
          position: 'QB',
          attributes: {
            armStrength: 90,
            accuracy: 92,
            vision: 88,
          },
        },
      });

      const mockResult = {
        overallRating: 88,
        breakdown: [
          {
            attributeName: 'armStrength',
            value: 90,
            weight: 0.15,
            contribution: 13.5,
          },
        ],
      };

      vi.mocked(playerOVRService.calculateOVRWithBreakdown).mockReturnValue(mockResult);

      await calculateOVR(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockResult };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockResult);
    });

    it('should return 400 when position is missing', async () => {
      const { req, res } = createMockContext({
        body: {
          attributes: { armStrength: 90 },
        },
      });

      await calculateOVR(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Position and attributes are required');
    });

    it('should return 400 when attributes is missing', async () => {
      const { req, res } = createMockContext({
        body: {
          position: 'QB',
        },
      });

      await calculateOVR(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Position and attributes are required');
    });

    it('should handle errors gracefully', async () => {
      const { req, res } = createMockContext({
        body: {
          position: 'INVALID',
          attributes: {},
        },
      });

      vi.mocked(playerOVRService.calculateOVRWithBreakdown).mockImplementation(() => {
        throw new Error('Invalid position');
      });

      await calculateOVR(req, res);

      expect(res._status).toBe(500);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Failed to calculate OVR');
    });
  });

  describe('getAttributeImportance', () => {
    it('should return attribute importance for position', async () => {
      const { req, res } = createMockContext({
        params: { position: 'QB' },
      });

      const mockImportance = [
        { attribute: 'accuracy', weight: 0.3 },
        { attribute: 'vision', weight: 0.2 },
      ];

      vi.mocked(playerOVRService.getAttributeImportance).mockReturnValue(mockImportance);

      await getAttributeImportance(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockImportance };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockImportance);
    });

    it('should handle errors gracefully', async () => {
      const { req, res } = createMockContext({
        params: { position: 'INVALID' },
      });

      vi.mocked(playerOVRService.getAttributeImportance).mockImplementation(() => {
        throw new Error('Invalid position');
      });

      await getAttributeImportance(req, res);

      expect(res._status).toBe(500);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
    });
  });

  describe('calculateMatchup', () => {
    it('should calculate matchup between two players', async () => {
      const { req, res } = createMockContext({
        body: {
          offensivePlayer: {
            id: '1',
            position: 'WR',
            attributes: { speed: 95 },
          },
          defensivePlayer: {
            id: '2',
            position: 'CB',
            attributes: { speed: 90 },
          },
        },
      });

      const mockAnalysis = {
        winner: 'offensive',
        advantage: 8,
        breakdown: {
          speed: { offensive: 95, defensive: 90, difference: 5 },
        },
        matchup: {
          offensivePlayer: { id: '1', name: 'WR', position: 'WR', overallRating: 95 },
          defensivePlayer: { id: '2', name: 'CB', position: 'CB', overallRating: 90 },
          advantage: 'offense' as const,
          advantagePercentage: 60,
          predictedWinProbability: 0.6,
          ovrDifference: 5,
        },
        keyFactors: ['speed'],
        recommendation: 'Good matchup',
      };

      vi.mocked(playerMatchupService.analyzeMatchup).mockReturnValue(mockAnalysis);

      await calculateMatchup(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockAnalysis };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockAnalysis);
    });

    it('should return 400 when offensive player is missing', async () => {
      const { req, res } = createMockContext({
        body: {
          defensivePlayer: { id: '2' },
        },
      });

      await calculateMatchup(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Both offensive and defensive players are required');
    });

    it('should return 400 when defensive player is missing', async () => {
      const { req, res } = createMockContext({
        body: {
          offensivePlayer: { id: '1' },
        },
      });

      await calculateMatchup(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
    });
  });

  describe('sortDepthChart', () => {
    it('should sort depth chart by OVR', async () => {
      const { req, res } = createMockContext({
        body: {
          players: [
            { id: '1', name: 'Player 1', overallRating: 85, position: 'WR', isStarter: true },
            { id: '2', name: 'Player 2', overallRating: 90, position: 'WR', isStarter: true },
          ],
        },
      });

      const mockSorted = [
        { id: '2', name: 'Player 2', overallRating: 90, depth: 1, position: 'WR', isStarter: true },
        { id: '1', name: 'Player 1', overallRating: 85, depth: 2, position: 'WR', isStarter: true },
      ];

      vi.mocked(depthChartService.sortByOVR).mockReturnValue(mockSorted);

      await sortDepthChart(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockSorted };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockSorted);
    });

    it('should return 400 when players array is missing', async () => {
      const { req, res } = createMockContext({
        body: {},
      });

      await sortDepthChart(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Players array is required');
    });

    it('should return 400 when players is not an array', async () => {
      const { req, res } = createMockContext({
        body: {
          players: 'not-an-array',
        },
      });

      await sortDepthChart(req, res);

      expect(res._status).toBe(400);
    });
  });

  describe('analyzeDepthChart', () => {
    it('should analyze depth chart quality', async () => {
      const { req, res } = createMockContext({
        body: {
          position: 'WR',
          players: [
            { id: '1', overallRating: 90 },
            { id: '2', overallRating: 85 },
            { id: '3', overallRating: 80 },
          ],
          starterCount: 2,
        },
      });

      const mockAnalysis = {
        position: 'WR',
        starters: [
          {
            id: '1',
            name: 'Player 1',
            overallRating: 90,
            position: 'WR',
            depth: 1,
            isStarter: true,
          },
          {
            id: '2',
            name: 'Player 2',
            overallRating: 85,
            position: 'WR',
            depth: 2,
            isStarter: true,
          },
        ],
        backups: [
          {
            id: '3',
            name: 'Player 3',
            overallRating: 80,
            position: 'WR',
            depth: 3,
            isStarter: false,
          },
        ],
        averageStarterOVR: 87.5,
        averageBackupOVR: 80,
        depthQuality: 'elite' as const,
      };

      vi.mocked(depthChartService.analyzeDepthChart).mockReturnValue(mockAnalysis);

      await analyzeDepthChart(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockAnalysis };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockAnalysis);
    });

    it('should return 400 when position is missing', async () => {
      const { req, res } = createMockContext({
        body: {
          players: [],
        },
      });

      await analyzeDepthChart(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
    });
  });

  describe('processSeasonDevelopment', () => {
    it('should process season development for player', async () => {
      const { req, res } = createMockContext({
        body: {
          player: {
            id: '1',
            name: 'Test Player',
            age: 24,
            overallRating: 85,
          },
          performance: {
            gamesPlayed: 16,
            statPerformance: 0.8,
          },
        },
      });

      const mockResult = {
        oldOVR: 85,
        newOVR: 87,
        developmentStage: 'developing',
        attributeChanges: [
          {
            attribute: 'speed',
            oldValue: 85,
            newValue: 87,
            change: 2,
          },
        ],
      };

      vi.mocked(playerDevelopmentService.processSeasonDevelopment).mockReturnValue(mockResult);

      await processSeasonDevelopment(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockResult };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockResult);
    });

    it('should return 400 when player is missing', async () => {
      const { req, res } = createMockContext({
        body: {},
      });

      await processSeasonDevelopment(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Player data is required');
    });
  });

  describe('predictDevelopment', () => {
    it('should predict future development', async () => {
      const { req, res } = createMockContext({
        body: {
          player: {
            id: '1',
            age: 22,
            overallRating: 80,
          },
          yearsAhead: 5,
        },
      });

      const mockPredictions = [
        {
          year: 1,
          age: 23,
          experience: 1,
          projectedOVR: 82,
          developmentStage: 'developing',
          stage: 'developing',
          confidence: 0.8,
        },
        {
          year: 2,
          age: 24,
          experience: 2,
          projectedOVR: 84,
          developmentStage: 'prime',
          stage: 'prime',
          confidence: 0.85,
        },
      ];

      vi.mocked(playerDevelopmentService.predictDevelopment).mockReturnValue(mockPredictions);

      await predictDevelopment(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as { success: boolean; data: typeof mockPredictions };
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockPredictions);
    });

    it('should use default yearsAhead when not provided', async () => {
      const { req, res } = createMockContext({
        body: {
          player: { id: '1', age: 22, overallRating: 80 },
        },
      });

      vi.mocked(playerDevelopmentService.predictDevelopment).mockReturnValue([]);

      await predictDevelopment(req, res);

      expect(playerDevelopmentService.predictDevelopment).toHaveBeenCalledWith(
        { id: '1', age: 22, overallRating: 80 },
        5
      );
    });
  });

  describe('calculatePotential', () => {
    it('should calculate player potential', async () => {
      const { req, res } = createMockContext({
        body: {
          player: {
            id: '1',
            age: 22,
            overallRating: 80,
          },
        },
      });

      const mockPotential = {
        currentOVR: 80,
        potentialCeiling: 92,
        potentialGrade: 'A',
        yearsToPeak: 3,
        developmentRisk: 0.2,
      };

      vi.mocked(playerDevelopmentService.calculatePotential).mockReturnValue(mockPotential);

      await calculatePotential(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: {
          currentOVR: number;
          potential: typeof mockPotential;
          roomToGrow: number;
        };
      };
      expect(response.success).toBe(true);
      expect(response.data.currentOVR).toBe(80);
      expect(response.data.potential).toEqual(mockPotential);
      expect(response.data.roomToGrow).toBe(12);
    });

    it('should return 400 when player is missing', async () => {
      const { req, res } = createMockContext({
        body: {},
      });

      await calculatePotential(req, res);

      expect(res._status).toBe(400);
      const response = res._json as { success: boolean; error: string };
      expect(response.success).toBe(false);
      expect(response.error).toBe('Player data is required');
    });
  });
});
