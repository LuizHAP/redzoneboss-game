/**
 * Player Stats Controller Tests
 *
 * Unit tests for the player stats endpoints.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PlayerStatsController } from './';
import { createMockContext } from '../../tests/helpers';
import { playerStatsTrackerService } from '@/services/playerStatsTracker';
import { initDatabase } from '@/db/connection';

// Mock the services
vi.mock('@/services/playerStatsTracker', () => ({
  playerStatsTrackerService: {
    getTopStatLeaders: vi.fn(),
    getPlayerSeasonStats: vi.fn(),
    calculateStatImpact: vi.fn(),
    updateStat: vi.fn(),
    batchUpdateStats: vi.fn(),
  },
}));

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@/db/schema', () => ({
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
          { playerId: '1', playerName: 'Tom Brady', position: 'QB', teamId: 'team-1', seasonId: 'season-1', gamesPlayed: 17, passingYards: 5000, passingTouchdowns: 40, interceptions: 5, completions: 400, attempts: 600, rushingYards: 0, rushingTouchdowns: 0, carries: 0, receivingYards: 0, receivingTouchdowns: 0, receptions: 0, targets: 0, tackles: 0, sacks: 0, forcedFumbles: 0, defensiveInterceptions: 0, fieldGoalsMade: 0, fieldGoalsAttempted: 0, extraPointsMade: 0, extraPointsAttempted: 0 },
        ],
        passingTouchdowns: [],
        rushingYards: [
          { playerId: '2', playerName: 'Derrick Henry', position: 'RB', teamId: 'team-2', seasonId: 'season-1', gamesPlayed: 17, passingYards: 0, passingTouchdowns: 0, interceptions: 0, completions: 0, attempts: 0, rushingYards: 2000, rushingTouchdowns: 15, carries: 350, receivingYards: 200, receivingTouchdowns: 0, receptions: 30, targets: 40, tackles: 0, sacks: 0, forcedFumbles: 0, defensiveInterceptions: 0, fieldGoalsMade: 0, fieldGoalsAttempted: 0, extraPointsMade: 0, extraPointsAttempted: 0 },
        ],
        rushingTouchdowns: [],
        receivingYards: [],
        receivingTouchdowns: [],
        tackles: [],
        sacks: [],
        interceptions: [],
        fieldGoalsMade: [],
      };

      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
        query: { limit: '10' },
      });

      await PlayerStatsController.getStatLeaders(req, res, vi.fn());

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: typeof mockLeaders;
      };

      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockLeaders);
      expect(playerStatsTrackerService.getTopStatLeaders).toHaveBeenCalledWith('season-1', 10);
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
      };
      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerStatsController.getStatLeaders(req, res, vi.fn());

      expect(playerStatsTrackerService.getTopStatLeaders).toHaveBeenCalledWith('season-1', 10);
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
      };
      const mockUserTeamPlayer = {
        passingYards: { playerId: '1', playerName: 'User QB', position: 'QB' },
      };

      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);
      vi.spyOn(PlayerStatsController, 'getUserTeamPlayerForStats').mockResolvedValue(mockUserTeamPlayer);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
        query: { userId: 'user-123', limit: '10' },
      });

      await PlayerStatsController.getStatLeaders(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: typeof mockLeaders & { userTeamPlayer: typeof mockUserTeamPlayer };
      };

      expect(response.success).toBe(true);
      expect(response.data.userTeamPlayer).toEqual(mockUserTeamPlayer);
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Database error');
      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
      });

      await PlayerStatsController.getStatLeaders(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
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

      await PlayerStatsController.getPlayerStats(req, res, vi.fn());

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

    it('should return 404 when stats not found', async () => {
      vi.mocked(playerStatsTrackerService.getPlayerSeasonStats).mockResolvedValue(null);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { playerId: '1', seasonId: 'season-1' },
      });

      await PlayerStatsController.getPlayerStats(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0] as Error;
      expect(error.message).toContain('not found');
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Service error');
      vi.mocked(playerStatsTrackerService.getPlayerSeasonStats).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { playerId: '1', seasonId: 'season-1' },
      });

      await PlayerStatsController.getPlayerStats(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('getUserTeamPlayerForStats', () => {
    // Note: This is a private helper method that requires complex database mocking.
    // It's tested indirectly through the getStatLeaders endpoint tests above.
    it('should be callable from getStatLeaders when userId is provided', async () => {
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
      };
      const mockUserTeamPlayer = {
        passingYards: { playerId: '1', playerName: 'User QB', position: 'QB' },
      };

      vi.mocked(playerStatsTrackerService.getTopStatLeaders).mockResolvedValue(mockLeaders);
      vi.spyOn(PlayerStatsController, 'getUserTeamPlayerForStats').mockResolvedValue(mockUserTeamPlayer);

      const { req, res } = createMockContext({
        params: { seasonId: 'season-1' },
        query: { userId: 'user-123', limit: '10' },
      });

      await PlayerStatsController.getStatLeaders(req, res, vi.fn());

      expect(PlayerStatsController.getUserTeamPlayerForStats).toHaveBeenCalledWith('season-1', 'user-123', mockLeaders);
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

      await PlayerStatsController.updatePlayerStat(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        message: string;
      };

      expect(response.success).toBe(true);
      expect(response.message).toBe('Stat updated successfully');
      expect(playerStatsTrackerService.updateStat).toHaveBeenCalledWith(
        '1',
        'season-1',
        'passingYards',
        5000
      );
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Update failed');
      vi.mocked(playerStatsTrackerService.updateStat).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        body: {
          playerId: '1',
          seasonId: 'season-1',
          statType: 'passingYards',
          value: 5000,
        },
      });

      await PlayerStatsController.updatePlayerStat(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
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

      await PlayerStatsController.batchUpdateStats(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        message: string;
      };

      expect(response.success).toBe(true);
      expect(response.message).toBe('Stats updated successfully');
      expect(playerStatsTrackerService.batchUpdateStats).toHaveBeenCalledWith(
        '1',
        'season-1',
        updates
      );
    });

    it('should handle errors and pass to next middleware', async () => {
      const mockError = new Error('Batch update failed');
      vi.mocked(playerStatsTrackerService.batchUpdateStats).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        body: {
          playerId: '1',
          seasonId: 'season-1',
          updates: {},
        },
      });

      await PlayerStatsController.batchUpdateStats(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });
});
