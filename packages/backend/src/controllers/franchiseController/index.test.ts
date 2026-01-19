/**
 * Franchise Controller Tests
 *
 * Unit tests for franchise/team management endpoints.
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createMockContext, mockTeams, mockStadiums, mockPlayers } from '@/tests/helpers';

// Mock the database connection
vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

// Mock the schema
vi.mock('@/db/schema', () => ({
  teams: { id: 'id', name: 'name', city: 'city' },
  stadiums: { id: 'id', name: 'name' },
  players: { id: 'id', teamId: 'teamId' },
}));

// Import after mocking
import { getDatabase, initDatabase } from '@/db/connection';
import {
  getAllFranchises,
  getFranchiseById,
  getFranchiseStadium,
  getFranchiseRoster,
  getAllStadiums,
  getStadiumById,
} from './';

describe('franchiseController', () => {
  let mockDb: {
    select: Mock;
    from: Mock;
    where: Mock;
    leftJoin: Mock;
    orderBy: Mock;
    limit: Mock;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Create fresh mock database for each test with proper chaining
    const createMockDb = () => {
      const mock: any = {
        select: vi.fn(),
        from: vi.fn(),
        where: vi.fn(),
        leftJoin: vi.fn(),
        orderBy: vi.fn(),
        limit: vi.fn(),
      };

      // Make all methods return the mock for chaining
      mock.select.mockReturnValue(mock);
      mock.from.mockReturnValue(mock);
      mock.where.mockReturnValue(mock);
      mock.leftJoin.mockReturnValue(mock);
      mock.orderBy.mockReturnValue(mock);
      mock.limit.mockReturnValue(mock);

      return mock;
    };

    mockDb = createMockDb();

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  describe('getAllFranchises', () => {
    it('should return all franchises successfully', async () => {
      const { req, res, next } = createMockContext();

      // Mock the database query chain to return teams
      mockDb.orderBy.mockResolvedValue(mockTeams);

      await getAllFranchises(req, res, next);

      expect(initDatabase).toHaveBeenCalled();
      expect(getDatabase).toHaveBeenCalled();
      expect(mockDb.select).toHaveBeenCalled();
      expect(mockDb.from).toHaveBeenCalled();
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          franchises: typeof mockTeams;
          count: number;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.franchises).toEqual(mockTeams);
      expect(response.data.count).toBe(mockTeams.length);
    });

    it('should call next with error when database is not initialized', async () => {
      const { req, res, next } = createMockContext();

      (getDatabase as Mock).mockReturnValue(null);

      await getAllFranchises(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database not initialized');
    });

    it('should handle database errors gracefully', async () => {
      const { req, res, next } = createMockContext();

      const dbError = new Error('Database connection failed');
      mockDb.orderBy.mockRejectedValue(dbError);

      await getAllFranchises(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toBe('Database connection failed');
    });
  });

  describe('getFranchiseById', () => {
    it('should return a franchise by ID with stadium details', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'team-1' },
      });

      const teamWithStadium = {
        ...mockTeams[0],
        stadium: mockStadiums[0],
      };

      mockDb.limit.mockResolvedValue([teamWithStadium]);

      await getFranchiseById(req, res, next);

      expect(mockDb.select).toHaveBeenCalled();
      expect(mockDb.leftJoin).toHaveBeenCalled();
      expect(mockDb.where).toHaveBeenCalled();
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: typeof teamWithStadium;
      };

      expect(response.success).toBe(true);
      expect(response.data).toEqual(teamWithStadium);
    });

    it('should call next with NotFoundError when franchise does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'non-existent' },
      });

      mockDb.limit.mockResolvedValue([]);

      await getFranchiseById(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });
  });

  describe('getFranchiseStadium', () => {
    it('should return stadium information for a franchise', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'team-1' },
      });

      // First call returns team
      mockDb.limit
        .mockResolvedValueOnce([{ id: 'team-1', name: 'Patriots', stadiumId: 'stadium-1' }])
        // Second call returns stadium
        .mockResolvedValueOnce([mockStadiums[0]]);

      await getFranchiseStadium(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          franchise: { id: string; name: string };
          stadium: (typeof mockStadiums)[0];
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.franchise.id).toBe('team-1');
      expect(response.data.stadium).toEqual(mockStadiums[0]);
    });

    it('should return error when franchise not found', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'non-existent' },
      });

      mockDb.limit.mockResolvedValue([]);

      await getFranchiseStadium(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });

    it('should return error when stadium not found for franchise', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'team-1' },
      });

      // Team exists but stadium doesn't
      mockDb.limit
        .mockResolvedValueOnce([{ id: 'team-1', name: 'Patriots', stadiumId: 'stadium-1' }])
        .mockResolvedValueOnce([]);

      await getFranchiseStadium(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('Stadium not found');
    });
  });

  describe('getFranchiseRoster', () => {
    it('should return roster for a franchise', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'team-1' },
      });

      const team1Players = mockPlayers.filter((p) => p.teamId === 'team-1');

      mockDb.limit.mockResolvedValueOnce([
        { id: 'team-1', name: 'Patriots', city: 'New England' },
      ]);
      mockDb.orderBy.mockResolvedValueOnce(team1Players);

      await getFranchiseRoster(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          franchise: { id: string; name: string; city: string };
          roster: typeof team1Players;
          count: number;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.franchise.id).toBe('team-1');
      expect(response.data.roster).toEqual(team1Players);
      expect(response.data.count).toBe(team1Players.length);
    });

    it('should return error when franchise not found for roster', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'non-existent' },
      });

      mockDb.limit.mockResolvedValue([]);

      await getFranchiseRoster(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });
  });

  describe('getAllStadiums', () => {
    it('should return all stadiums', async () => {
      const { req, res, next } = createMockContext();

      mockDb.orderBy.mockResolvedValue(mockStadiums);

      await getAllStadiums(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          stadiums: typeof mockStadiums;
          count: number;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.stadiums).toEqual(mockStadiums);
      expect(response.data.count).toBe(mockStadiums.length);
    });
  });

  describe('getStadiumById', () => {
    it('should call database methods to get stadium and teams', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'stadium-1' },
      });

      // Setup mock chain: first query gets stadium, second gets teams
      // The controller does: db.select().from(stadiums).where().limit()
      // Then: db.select().from(teams).where()
      const stadiumResult = [mockStadiums[0]];
      const teamsResult = [{ id: 'team-1', name: 'Patriots', city: 'New England', abbreviation: 'NE' }];

      // Create a proper chain mock
      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.limit.mockResolvedValueOnce(stadiumResult);
      mockDb.where.mockResolvedValueOnce(teamsResult);

      await getStadiumById(req, res, next);

      // Verify database methods were called
      expect(initDatabase).toHaveBeenCalled();
      expect(getDatabase).toHaveBeenCalled();
      expect(mockDb.select).toHaveBeenCalled();
      expect(mockDb.from).toHaveBeenCalled();
    });

    it('should return error when stadium not found', async () => {
      const { req, res, next } = createMockContext({
        params: { id: 'non-existent' },
      });

      mockDb.limit.mockResolvedValue([]);

      await getStadiumById(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error?.message).toContain('not found');
    });
  });
});
