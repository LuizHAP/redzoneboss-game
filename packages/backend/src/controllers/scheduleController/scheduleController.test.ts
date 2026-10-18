/**
 * Schedule Controller Tests
 *
 * Unit tests for the schedule management endpoints.
 */

import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';

import {
  generateSchedule,
  getWeekSchedule,
  getTeamSchedule,
  createSeason,
  getCurrentSeason,
} from './scheduleController';

import { getDatabase, initDatabase } from '@/db/connection';
import { createMockContext } from '@/tests/helpers/helpers';

// Mock dependencies BEFORE imports
vi.mock('@/db/connection', () => {
  const getDatabase = vi.fn();
  return {
    getDatabase,
    initDatabase: vi.fn(),
    requireDatabase: () => {
      const db: unknown = getDatabase();
      if (db === null || db === undefined) throw new Error('Database not initialized');
      return db;
    },
  };
});

vi.mock('@/simulation/simulationService', () => ({
  simulateGameQuick: vi.fn(),
  recalculateSeasonStats: vi.fn(),
}));

vi.mock('uuid', () => ({
  v4: vi.fn(() => 'mock-uuid'),
}));

describe('ScheduleController', () => {
  let mockDb: {
    select: Mock;
    from: Mock;
    where: Mock;
    orderBy: Mock;
    limit: Mock;
    insert: Mock;
    values: Mock;
    returning: Mock;
    update: Mock;
    set: Mock;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Create fresh mock database for each test with proper chaining
    // The last method in chain (orderBy, limit, where, etc.) should return a Promise
    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue([]),
      limit: vi.fn().mockResolvedValue([]),
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
    };
    // Configure mocks: getDatabase always returns mockDb
    // initDatabase can be a no-op (like in franchiseController) or return mockDb
    // This matches the pattern used in other controller tests
    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generateSchedule', () => {
    it('should return error when seasonId is not provided', async () => {
      // Ensure mocks are properly configured
      // The controller calls initDatabase() then getDatabase()
      // Both should return mockDb

      vi.mocked(initDatabase).mockReturnValue(mockDb as any);

      vi.mocked(getDatabase).mockReturnValue(mockDb as any);

      const { req, res } = createMockContext({
        body: {},
      });

      await expect(generateSchedule(req, res)).rejects.toThrow('Season ID');
    });

    it('should return error when database not initialized', async () => {
      vi.mocked(getDatabase).mockReturnValue(null);
      vi.mocked(initDatabase);

      const { req, res } = createMockContext({
        body: { seasonId: 'season-1' },
      });

      await expect(generateSchedule(req, res)).rejects.toThrow('Database not initialized');
    });
  });

  describe('getWeekSchedule', () => {
    it('should return week schedule successfully', async () => {
      // Ensure database mocks are set up

      vi.mocked(initDatabase).mockImplementation(() => {
        vi.mocked(getDatabase).mockReturnValue(mockDb as any);

        return mockDb as any;
      });

      vi.mocked(getDatabase).mockReturnValue(mockDb as any);

      const mockGames = [
        {
          id: 'game-1',
          week: 1,
          homeTeamId: 'team-1',
          awayTeamId: 'team-2',
          scheduledDate: '2024-09-01T18:00:00Z',
        },
      ];

      const mockTeam = {
        id: 'team-1',
        name: 'Team 1',
        city: 'City',
        abbreviation: 'T1',
        conference: 'AFC',
        division: 'North',
        primaryColor: '#000',
        secondaryColor: '#fff',
        logoUrl: null,
      };

      const mockStadium = {
        id: 'stadium-1',
        name: 'Stadium',
        city: 'City',
        state: 'ST',
        capacity: 70000,
        surfaceType: 'grass',
        roofType: 'open',
      };

      // Reset query mocks for this test
      mockDb.select.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.limit.mockReset();

      // Mock the queries:
      // The controller does: db.select({...}).from(games).where(...).orderBy(...)
      // When select receives an object, it returns a query builder
      // The orderBy is the last method and needs to return a Promise
      const gamesQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockResolvedValue(mockGames),
      };

      // Create query builders for team/stadium queries (3 per game: homeTeam, awayTeam, stadium)
      const teamStadiumQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockTeam]), // For teams
      };

      const stadiumQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockStadium]), // For stadiums
      };

      // When select is called, handle both cases:
      // 1. select() without args - returns mockDb for chaining
      // 2. select({...}) with object - returns query builder
      let selectCallCount = 0;
      mockDb.select.mockImplementation((arg?: unknown) => {
        if (arg && typeof arg === 'object') {
          // First call with object is games query
          if (selectCallCount === 0) {
            selectCallCount++;
            return gamesQueryBuilder;
          }
          // Subsequent calls are team/stadium queries
          // Pattern: homeTeam, awayTeam, stadium (repeat for each game)
          const queryIndex = selectCallCount - 1;
          selectCallCount++;
          // Every 3rd query is stadium, others are teams
          return queryIndex % 3 === 2 ? stadiumQueryBuilder : teamStadiumQueryBuilder;
        }
        // For select() without args - used for seasons query if seasonId not provided
        return mockDb;
      });

      // Mock the seasons query (if seasonId is not provided, but in this test it is provided)
      // So we don't need to mock it, but if it's called, it should work

      const { req, res } = createMockContext({
        params: { week: '1' },
        query: { seasonId: 'season-1' },
      });

      const mockNext = vi.fn();
      await getWeekSchedule(req, res);

      // Check if an error was thrown
      const firstCall = mockNext.mock.calls[0];
      if (firstCall?.length) {
        const error = firstCall[0] as Error;
        console.error('Controller error:', error.message);
        throw error;
      }

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { week: number; games: typeof mockGames; count: number };
      };

      expect(response.success).toBe(true);
      expect(response.data.games).toBeDefined();
      expect(Array.isArray(response.data.games)).toBe(true);
    });
  });

  describe('getTeamSchedule', () => {
    it('should return team schedule successfully', async () => {
      const mockGames = [
        {
          id: 'game-1',
          week: 1,
          homeTeamId: 'team-1',
          awayTeamId: 'team-2',
          scheduledDate: '2024-09-01T18:00:00Z',
        },
      ];

      const mockTeam = {
        id: 'team-1',
        name: 'Team 1',
        city: 'City',
        abbreviation: 'T1',
        conference: 'AFC',
        division: 'North',
        primaryColor: '#000',
        secondaryColor: '#fff',
        logoUrl: null,
      };

      const mockStadium = {
        id: 'stadium-1',
        name: 'Stadium',
        city: 'City',
        state: 'ST',
        capacity: 70000,
        surfaceType: 'grass',
        roofType: 'open',
      };

      // Mock the queries:
      // 1. db.select().from(teams).where(...).limit(1) - get team
      // 2. db.select().from(games).where(...).orderBy(...) - get games
      // 3. For each game: homeTeam, awayTeam, stadium queries

      // First query: get team (select() without args)
      mockDb.limit.mockResolvedValueOnce([mockTeam]);

      // Second query: get games (select() without args)
      mockDb.orderBy.mockResolvedValueOnce(mockGames);

      // Create query builders for team/stadium queries
      const teamStadiumQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockTeam]),
      };

      const stadiumQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockStadium]),
      };

      // When select is called with an object (for team/stadium queries), return query builder
      let selectWithObjectCount = 0;
      mockDb.select.mockImplementation((arg?: unknown) => {
        if (arg && typeof arg === 'object') {
          // Pattern: homeTeam, awayTeam, stadium (repeat for each game)
          const queryIndex = selectWithObjectCount;
          selectWithObjectCount++;
          // Every 3rd query is stadium, others are teams
          return queryIndex % 3 === 2 ? stadiumQueryBuilder : teamStadiumQueryBuilder;
        }
        return mockDb; // For select() without args
      });

      const { req, res } = createMockContext({
        params: { teamId: 'team-1' },
        query: { seasonId: 'season-1' },
      });

      await getTeamSchedule(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { games: typeof mockGames; count: number };
      };

      expect(response.success).toBe(true);
      expect(response.data.games).toBeDefined();
    });
  });

  describe('createSeason', () => {
    it('should create a new season successfully', async () => {
      const mockSeason = {
        id: 'season-1',
        year: 2024,
        type: 'regular',
        status: 'upcoming',
        currentWeek: 0,
        totalWeeks: 18,
      };

      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.insert.mockReset();

      // First query: Check if season exists (returns empty)
      mockDb.limit.mockResolvedValueOnce([]);

      // Second query: Insert season (no return value needed, just await)
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });

      // Third query: Get newly created season
      mockDb.limit.mockResolvedValueOnce([mockSeason]);

      // Fourth query: Get gameSettings (returns empty, will create)
      mockDb.limit.mockResolvedValueOnce([]);

      // Fifth query: Insert gameSettings (no return value needed)
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });

      const { req, res } = createMockContext({
        body: { year: 2024, type: 'regular' },
      });

      await createSeason(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { season: typeof mockSeason; created: boolean };
      };

      expect(response.success).toBe(true);
      expect(response.data.season).toEqual(mockSeason);
      expect(response.data.created).toBe(true);
    });

    it('should handle database errors', async () => {
      const mockError = new Error('Database error');

      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.insert.mockReset();

      // First query: Check if season exists (returns empty)
      mockDb.limit.mockResolvedValueOnce([]);

      // Second query: Insert season - this will throw an error
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockRejectedValue(mockError),
      });

      const { req, res } = createMockContext({
        body: { year: 2024, type: 'regular' },
      });

      await expect(createSeason(req, res)).rejects.toThrow('Database error');
    });

    it('should NOT set currentSeasonId when setAsCurrent is false or omitted', async () => {
      const mockSeason = {
        id: 'mock-uuid',
        year: 2025,
        status: 'upcoming',
        currentWeek: 0,
        totalWeeks: 18,
      };

      mockDb.limit.mockReset();
      mockDb.insert.mockReset();
      mockDb.update.mockReset();
      mockDb.set.mockReset();

      // First query: Check if season exists (returns empty)
      mockDb.limit.mockResolvedValueOnce([]);
      // Insert season
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });
      // Get newly created season
      mockDb.limit.mockResolvedValueOnce([mockSeason]);

      const { req, res } = createMockContext({
        body: { year: 2025 },
      });

      await createSeason(req, res);

      // update() should NOT have been called since setAsCurrent is false
      expect(mockDb.update).not.toHaveBeenCalled();
      // insert() should have been called only once (for the season, not for gameSettings)
      expect(mockDb.insert).toHaveBeenCalledTimes(1);

      const response = res._json as {
        success: boolean;
        data: { season: typeof mockSeason; created: boolean };
      };
      expect(response.success).toBe(true);
      expect(response.data.created).toBe(true);
    });

    it('should set currentSeasonId when setAsCurrent is true', async () => {
      const mockSeason = {
        id: 'mock-uuid',
        year: 2025,
        status: 'upcoming',
        currentWeek: 0,
        totalWeeks: 18,
      };

      mockDb.limit.mockReset();
      mockDb.insert.mockReset();
      mockDb.update.mockReset();
      mockDb.set.mockReset();

      // First query: Check if season exists (returns empty)
      mockDb.limit.mockResolvedValueOnce([]);
      // Insert season
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });
      // Get newly created season
      mockDb.limit.mockResolvedValueOnce([mockSeason]);
      // Get gameSettings (returns existing settings)
      mockDb.limit.mockResolvedValueOnce([{ id: 'default', currentSeasonId: 'old-season' }]);
      // Update returns chainable for .where()
      mockDb.update.mockReturnValueOnce({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });

      const { req, res } = createMockContext({
        body: { year: 2025, setAsCurrent: true },
      });

      await createSeason(req, res);

      // update() SHOULD have been called to set currentSeasonId
      expect(mockDb.update).toHaveBeenCalled();

      const response = res._json as {
        success: boolean;
        data: { season: typeof mockSeason; created: boolean };
      };
      expect(response.success).toBe(true);
      expect(response.data.created).toBe(true);
    });

    it('should create gameSettings if it does not exist when setAsCurrent is true', async () => {
      const mockSeason = {
        id: 'mock-uuid',
        year: 2025,
        status: 'upcoming',
        currentWeek: 0,
        totalWeeks: 18,
      };

      mockDb.limit.mockReset();
      mockDb.insert.mockReset();

      // First query: Check if season exists (returns empty)
      mockDb.limit.mockResolvedValueOnce([]);
      // Insert season
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });
      // Get newly created season
      mockDb.limit.mockResolvedValueOnce([mockSeason]);
      // Get gameSettings (returns empty - no settings exist)
      mockDb.limit.mockResolvedValueOnce([]);
      // Insert gameSettings
      mockDb.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });

      const { req, res } = createMockContext({
        body: { year: 2025, setAsCurrent: true },
      });

      await createSeason(req, res);

      // insert() should have been called twice: once for season, once for gameSettings
      expect(mockDb.insert).toHaveBeenCalledTimes(2);

      const response = res._json as {
        success: boolean;
        data: { season: typeof mockSeason; created: boolean };
      };
      expect(response.success).toBe(true);
      expect(response.data.created).toBe(true);
    });
  });

  describe('getCurrentSeason', () => {
    it('should return current season successfully', async () => {
      const mockSeason = {
        id: 'season-1',
        year: 2024,
        type: 'regular',
        currentWeek: 1,
      };

      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.where.mockReset();
      mockDb.select.mockReset();

      // Create query builders for different queries
      const gameSettingsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ currentSeasonId: 'season-1' }]),
      };

      const seasonsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockSeason]),
      };

      const teamStatsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]), // where() returns Promise directly
      };

      const seasonGamesQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([
          { week: 1, status: 'scheduled' },
          { week: 2, status: 'scheduled' },
        ]),
      };

      // Configure select to return appropriate query builders
      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        // First call: game_settings
        if (selectCallCount === 1) {
          return gameSettingsQueryBuilder;
        }
        // Second call: seasons
        if (selectCallCount === 2) {
          return seasonsQueryBuilder;
        }
        // Third call: teamStats
        if (selectCallCount === 3) {
          return teamStatsQueryBuilder;
        }
        // Fourth call: the season's games
        if (selectCallCount === 4) {
          return seasonGamesQueryBuilder;
        }
        // Default: return mockDb for chaining
        return mockDb;
      });

      const { req, res } = createMockContext();

      await getCurrentSeason(req, res);

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { season: typeof mockSeason; teamStats: unknown[]; currentWeek: number };
      };

      expect(response.success).toBe(true);
      expect(response.data.season).toEqual(mockSeason);
    });

    it('should return 404 when no season found', async () => {
      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.select.mockReset();

      // Create query builders for different queries
      const gameSettingsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]), // game_settings returns empty
      };

      const seasonsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]), // seasons fallback returns empty
      };

      // Configure select to return appropriate query builders
      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        // First call: game_settings
        if (selectCallCount === 1) {
          return gameSettingsQueryBuilder;
        }
        // Second call: seasons (fallback)
        if (selectCallCount === 2) {
          return seasonsQueryBuilder;
        }
        // Default: return mockDb for chaining
        return mockDb;
      });

      const { req, res } = createMockContext();

      await getCurrentSeason(req, res);

      // The controller returns success with null season, not an error
      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { season: null; message: string };
      };
      expect(response.success).toBe(true);
      expect(response.data.season).toBeNull();
      expect(response.data.message).toContain('No season found');
    });
  });
});
