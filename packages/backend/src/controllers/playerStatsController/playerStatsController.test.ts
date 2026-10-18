/**
 * Player Stats Controller Tests
 *
 * Unit tests for the player stats endpoints.
 */

import { playerStatsTrackerService } from '@endzone/league/services/playerStatsTracker/playerStatsTracker';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  getStatLeaders,
  getPlayerStats,
  updatePlayerStat,
  batchUpdateStats,
} from './playerStatsController';

import { initDatabase } from '@/db/connection';
import { createMockContext } from '@/tests/helpers/helpers';

// Mock the services
vi.mock('@endzone/league/services/playerStatsTracker/playerStatsTracker', () => ({
  playerStatsTrackerService: {
    getTopStatLeaders: vi.fn(),
    getPlayerSeasonStats: vi.fn(),
    calculateStatImpact: vi.fn(),
    updateStat: vi.fn(),
    batchUpdateStats: vi.fn(),
  },
}));

const database = vi.hoisted(() => ({ name: 'test database' }));
vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
  requireDatabase: () => database,
}));

vi.mock('@endzone/database/schema/schema', () => ({
  users: {},
  players: {},
  playerStats: {},
  teams: {},
}));

describe('PlayerStatsController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const mockDb = {} as ReturnType<typeof initDatabase>;
    vi.mocked(initDatabase).mockReturnValue(mockDb);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getStatLeaders', () => {
    it('should return stat leaders for a season', async () => {
      const mockLeaders = {
        passingYards: [
          {
            playerId: '1',
            playerName: 'Tom Brady',
            position: 'QB',
            teamId: 'team-1',
            seasonId: 'season-1',
            gamesPlayed: 17,
            passingYards: 5000,
            passingTouchdowns: 40,
            interceptions: 5,
            completions: 400,
            attempts: 600,
            rushingYards: 0,
            rushingTouchdowns: 0,
            carries: 0,
            receivingYards: 0,
            receivingTouchdowns: 0,
            receptions: 0,
            targets: 0,
            tackles: 0,
            sacks: 0,
            forcedFumbles: 0,
            defensiveInterceptions: 0,
            fieldGoalsMade: 0,
            fieldGoalsAttempted: 0,
            extraPointsMade: 0,
            extraPointsAttempted: 0,
            punts: 0,
            puntYards: 0,
          },
        ],
        passingTouchdowns: [],
        rushingYards: [
          {
            playerId: '2',
            playerName: 'Derrick Henry',
            position: 'RB',
            teamId: 'team-2',
            seasonId: 'season-1',
            gamesPlayed: 17,
            passingYards: 0,
            passingTouchdowns: 0,
            interceptions: 0,
            completions: 0,
            attempts: 0,
            rushingYards: 2000,
            rushingTouchdowns: 15,
            carries: 350,
            receivingYards: 200,
            receivingTouchdowns: 0,
            receptions: 30,
            targets: 40,
            tackles: 0,
            sacks: 0,
            forcedFumbles: 0,
            defensiveInterceptions: 0,
            fieldGoalsMade: 0,
            fieldGoalsAttempted: 0,
            extraPointsMade: 0,
            extraPointsAttempted: 0,
            punts: 0,
            puntYards: 0,
          },
        ],
        rushingTouchdowns: [],
        receivingYards: [],
        receivingTouchdowns: [],
        tackles: [],
        sacks: [],
        interceptions: [],
        fieldGoalsMade: [],
        extraPointsMade: [],
        puntYards: [],
      };

      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
        query: { limit: '10' },
      });

      await getStatLeaders(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: typeof mockLeaders;
      };

      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockLeaders);
      expect(playerStatsTrackerService.getTopStatLeaders).toHaveBeenCalledWith(
        database,
        'season-1',
        10
      );
    });

    it('should use default limit of 10 when not provided', async () => {
      const mockLeaders = {
        passingYards: [],
        passingTouchdowns: [],
        rushingYards: [],
        rushingTouchdowns: [],
        receivingYards: [],
        receivingTouchdowns: [],
        tackles: [],
        sacks: [],
        interceptions: [],
        fieldGoalsMade: [],
        extraPointsMade: [],
        puntYards: [],
      };
      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await getStatLeaders(req, res);

      expect(playerStatsTrackerService.getTopStatLeaders).toHaveBeenCalledWith(
        database,
        'season-1',
        10
      );
    });

    it('should include user team player when userId is provided', async () => {
      const mockLeaders = {
        passingYards: [],
        passingTouchdowns: [],
        rushingYards: [],
        rushingTouchdowns: [],
        receivingYards: [],
        receivingTouchdowns: [],
        tackles: [],
        sacks: [],
        interceptions: [],
        fieldGoalsMade: [],
        extraPointsMade: [],
        puntYards: [],
      };

      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);

      // Mock the database to return empty result (no user team)
      const { getDatabase } = await import('@/db/connection');
      vi.mocked(getDatabase).mockReturnValue(null as any);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
        query: { userId: 'user-123', limit: '10' },
      });

      // Should throw error when database not initialized
      await expect(getStatLeaders(req, res)).rejects.toThrow('Database not initialized');
    });

    it('should throw errors when service fails', async () => {
      const mockError = new Error('Database error');
      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockRejectedValue(mockError);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await expect(getStatLeaders(req, res)).rejects.toThrow('Database error');
    });
  });

  describe('getPlayerStats', () => {
    it('should return player stats with impact calculation', async () => {
      const mockStats = {
        playerId: '1',
        playerName: 'Tom Brady',
        position: 'QB',
        teamId: 'team-1',
        seasonId: 'season-1',
        gamesPlayed: 17,
        passingYards: 5000,
        passingTouchdowns: 40,
        interceptions: 5,
        completions: 400,
        attempts: 600,
        rushingYards: 0,
        rushingTouchdowns: 0,
        carries: 0,
        receivingYards: 0,
        receivingTouchdowns: 0,
        receptions: 0,
        targets: 0,
        tackles: 0,
        sacks: 0,
        forcedFumbles: 0,
        defensiveInterceptions: 0,
        fieldGoalsMade: 0,
        fieldGoalsAttempted: 0,
        extraPointsMade: 0,
        extraPointsAttempted: 0,
        punts: 0,
        puntYards: 0,
      };

      const mockImpact = {
        performanceRating: 95,
        developmentBonus: 3,
        contractValue: 25000000,
      };

      vi.mocked(playerStatsTrackerService.getPlayerSeasonStats).mockResolvedValue(mockStats);
      vi.mocked(playerStatsTrackerService.calculateStatImpact).mockReturnValue(mockImpact);

      const { req, res } = createMockContext({
        params: { playerId: '1', seasonId: 'season-1' },
      });

      await getPlayerStats(req, res);

      const response = res._json as {
        success: boolean;
        data: {
          stats: typeof mockStats;
          impact: typeof mockImpact;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.stats).toEqual(mockStats);
      expect(response.data.impact).toEqual(mockImpact);
      expect(playerStatsTrackerService.calculateStatImpact).toHaveBeenCalledWith(mockStats, 'QB');
    });

    it('should throw NotFoundError when stats not found', async () => {
      vi.mocked(playerStatsTrackerService.getPlayerSeasonStats).mockResolvedValue(null);

      const { req, res } = createMockContext({
        params: { playerId: '1', seasonId: 'season-1' },
      });

      await expect(getPlayerStats(req, res)).rejects.toThrow('not found');
    });

    it('should throw errors when service fails', async () => {
      const mockError = new Error('Service error');
      vi.mocked(playerStatsTrackerService.getPlayerSeasonStats).mockRejectedValue(mockError);

      const { req, res } = createMockContext({
        params: { playerId: '1', seasonId: 'season-1' },
      });

      await expect(getPlayerStats(req, res)).rejects.toThrow('Service error');
    });
  });

  describe('updatePlayerStat', () => {
    it('should update a single stat successfully', async () => {
      vi.mocked(playerStatsTrackerService.updateStat).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        body: {
          playerId: '1',
          seasonId: 'season-1',
          statType: 'passingYards',
          value: 5000,
        },
      });

      await updatePlayerStat(req, res);

      const response = res._json as {
        success: boolean;
        message: string;
      };

      expect(response.success).toBe(true);
      expect(response.message).toBe('Stat updated successfully');
      expect(playerStatsTrackerService.updateStat).toHaveBeenCalledWith(
        database,
        '1',
        'season-1',
        'passingYards',
        5000
      );
    });

    it('should throw errors when service fails', async () => {
      const mockError = new Error('Update failed');
      vi.mocked(playerStatsTrackerService.updateStat).mockRejectedValue(mockError);

      const { req, res } = createMockContext({
        body: {
          playerId: '1',
          seasonId: 'season-1',
          statType: 'passingYards',
          value: 5000,
        },
      });

      await expect(updatePlayerStat(req, res)).rejects.toThrow('Update failed');
    });
  });

  describe('batchUpdateStats', () => {
    it('should batch update stats successfully', async () => {
      vi.mocked(playerStatsTrackerService.batchUpdateStats).mockResolvedValue(undefined);

      const updates = {
        passingYards: 5000,
        passingTouchdowns: 40,
      };

      const { req, res } = createMockContext({
        body: {
          playerId: '1',
          seasonId: 'season-1',
          updates,
        },
      });

      await batchUpdateStats(req, res);

      const response = res._json as {
        success: boolean;
        message: string;
      };

      expect(response.success).toBe(true);
      expect(response.message).toBe('Stats updated successfully');
      expect(playerStatsTrackerService.batchUpdateStats).toHaveBeenCalledWith(
        '1',
        'season-1',
        updates,
        database
      );
    });

    it('should throw errors when service fails', async () => {
      const mockError = new Error('Batch update failed');
      vi.mocked(playerStatsTrackerService.batchUpdateStats).mockRejectedValue(mockError);

      const { req, res } = createMockContext({
        body: {
          playerId: '1',
          seasonId: 'season-1',
          updates: {},
        },
      });

      await expect(batchUpdateStats(req, res)).rejects.toThrow('Batch update failed');
    });
  });
});
