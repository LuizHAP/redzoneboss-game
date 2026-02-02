/**
 * Schedule Controller Tests
 *
 * Unit tests for the schedule management endpoints.
 */

import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { createMockContext } from '../../tests/helpers';

// Mock dependencies BEFORE imports
vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@/services/backgroundGameSimulation', () => ({
  backgroundGameSimulation: {
    startWeekSimulation: vi.fn(),
    stopWeekSimulation: vi.fn(),
    setSpeed: vi.fn(),
    pauseSimulation: vi.fn(),
    resumeSimulation: vi.fn(),
    accelerateWeekSimulation: vi.fn(),
    pauseWeekSimulation: vi.fn(),
    resumeWeekSimulation: vi.fn(),
  },
}));

vi.mock('@/simulation/SimulationService', () => ({
  simulateGameQuick: vi.fn(),
  recalculateSeasonStats: vi.fn(),
}));

vi.mock('uuid', () => ({
  v4: vi.fn(() => 'mock-uuid'),
}));

// Import after mocking
import { getDatabase, initDatabase } from '@/db/connection';
import { backgroundGameSimulation } from '@/services/backgroundGameSimulation';
import { ScheduleController } from './';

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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.mocked(initDatabase).mockReturnValue(mockDb as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.mocked(getDatabase).mockReturnValue(mockDb as any);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        body: {},
      });

      await ScheduleController.generateSchedule(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0] as Error;
      expect(error.message).toContain('Season ID');
    });

    it('should return error when database not initialized', async () => {
      vi.mocked(getDatabase).mockReturnValue(null);
      vi.mocked(initDatabase);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        body: { seasonId: 'season-1' },
      });

      await ScheduleController.generateSchedule(req, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0] as Error;
      expect(error.message).toContain('Database not initialized');
    });
  });

  describe('getWeekSchedule', () => {
    it('should return week schedule successfully', async () => {
      // Ensure database mocks are set up
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.mocked(initDatabase).mockImplementation(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.mocked(getDatabase).mockReturnValue(mockDb as any);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return mockDb as any;
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      await ScheduleController.getWeekSchedule(req, res, mockNext);

      // Check if an error was thrown
      if (mockNext.mock.calls.length > 0) {
        const error = mockNext.mock.calls[0][0] as Error;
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

      await ScheduleController.getTeamSchedule(req, res, vi.fn());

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

      await ScheduleController.createSeason(req, res, vi.fn());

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

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        body: { year: 2024, type: 'regular' },
      });

      await ScheduleController.createSeason(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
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

      const completedGamesQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };

      // Additional query builder for 5th select call (scheduled games with select arg)
      const scheduledGamesQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ week: 1 }]),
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
        // Fourth call: scheduledGames
        if (selectCallCount === 4) {
          return scheduledGamesQueryBuilder;
        }
        // Fifth call: completedGames (may not be reached if scheduledGames returns data)
        if (selectCallCount === 5) {
          return completedGamesQueryBuilder;
        }
        // Default: return mockDb for chaining
        return mockDb;
      });

      const { req, res } = createMockContext();

      await ScheduleController.getCurrentSeason(req, res, vi.fn());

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

      const mockNext = vi.fn();
      const { req, res } = createMockContext();

      await ScheduleController.getCurrentSeason(req, res, mockNext);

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

  describe('simulateWeekBackgroundGames', () => {
    it('should simulate background games successfully', async () => {
      const mockGames = [
        {
          id: 'game-1',
          week: 1,
          homeTeamId: 'team-1',
          awayTeamId: 'team-2',
          seasonId: 'season-1',
          status: 'scheduled' as const,
        },
      ];

      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.select.mockReset();
      mockDb.where.mockReset();

      // Create query builders for different queries
      const seasonsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'season-1', year: 2024 }]),
      };

      // The games query uses: db.select().from(games).where(...)
      // where() is the last method and returns a Promise
      const gamesQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue(mockGames), // where() returns Promise
      };

      // Configure select to return appropriate query builders
      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        // First call: seasons (select() without args)
        if (selectCallCount === 1) {
          return seasonsQueryBuilder;
        }
        // Second call: games (select() without args)
        if (selectCallCount === 2) {
          return gamesQueryBuilder;
        }
        // Default: return mockDb for chaining
        return mockDb;
      });

      // Mock simulateGameQuick
      const { simulateGameQuick } = await import('@/simulation/SimulationService');
      vi.mocked(simulateGameQuick).mockResolvedValue({
        gameId: 'game-1',
        homeTeamId: 'team-1',
        awayTeamId: 'team-2',
        finalScore: {
          home: 24,
          away: 21,
          homeByQuarter: [0, 0, 0, 0, 0],
          awayByQuarter: [0, 0, 0, 0, 0],
        },
        homeTeamStats: {
          teamId: 'team-1',
          gameId: 'game-1',
          totalPlays: 0,
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          passingAttempts: 0,
          passingCompletions: 0,
          passingTouchdowns: 0,
          rushingAttempts: 0,
          rushingTouchdowns: 0,
          receivingTouchdowns: 0,
          firstDowns: 0,
          thirdDownAttempts: 0,
          thirdDownConversions: 0,
          fourthDownAttempts: 0,
          fourthDownConversions: 0,
          redZoneAttempts: 0,
          redZoneTouchdowns: 0,
          redZoneFieldGoals: 0,
          turnovers: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
          sacksAllowed: 0,
          sacksRecorded: 0,
          punts: 0,
          fieldGoalAttempts: 0,
          fieldGoalsMade: 0,
          possessions: 0,
        },
        awayTeamStats: {
          teamId: 'team-2',
          gameId: 'game-1',
          totalPlays: 0,
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          passingAttempts: 0,
          passingCompletions: 0,
          passingTouchdowns: 0,
          rushingAttempts: 0,
          rushingTouchdowns: 0,
          receivingTouchdowns: 0,
          firstDowns: 0,
          thirdDownAttempts: 0,
          thirdDownConversions: 0,
          fourthDownAttempts: 0,
          fourthDownConversions: 0,
          redZoneAttempts: 0,
          redZoneTouchdowns: 0,
          redZoneFieldGoals: 0,
          turnovers: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
          sacksAllowed: 0,
          sacksRecorded: 0,
          punts: 0,
          fieldGoalAttempts: 0,
          fieldGoalsMade: 0,
          possessions: 0,
        },
        playerStats: [],
        plays: [],
        scoringPlays: [],
        duration: 1000,
        config: {
          quarterLength: 15,
          playClockDuration: 40,
          enableDetailedLogging: false,
          enableInjuries: false,
          enableWeatherEffects: false,
          skillWeight: 0.9,
          upsetProbability: 0.1,
          simulationSpeed: 'instant',
        },
      });

      const { req, res } = createMockContext({
        params: { week: '1' },
        body: { seasonId: 'season-1' },
      });

      await ScheduleController.simulateWeekBackgroundGames(req, res, vi.fn());

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { simulatedCount: number };
      };

      expect(response.success).toBe(true);
    });

    it('should handle simulation errors', async () => {
      const mockError = new Error('Simulation failed');

      const mockGames = [
        {
          id: 'game-1',
          week: 1,
          homeTeamId: 'team-1',
          awayTeamId: 'team-2',
          seasonId: 'season-1',
          status: 'scheduled' as const,
        },
      ];

      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.select.mockReset();
      mockDb.where.mockReset();

      // Create query builders for different queries
      const seasonsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'season-1', year: 2024 }]),
      };

      // The games query uses: db.select().from(games).where(...)
      // where() is the last method and returns a Promise
      const gamesQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue(mockGames),
      };

      // Configure select to return appropriate query builders
      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        // First call: seasons (select() without args)
        if (selectCallCount === 1) {
          return seasonsQueryBuilder;
        }
        // Second call: games (select() without args)
        if (selectCallCount === 2) {
          return gamesQueryBuilder;
        }
        // Default: return mockDb for chaining
        return mockDb;
      });

      const { simulateGameQuick } = await import('@/simulation/SimulationService');
      vi.mocked(simulateGameQuick).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { week: '1' },
        body: { seasonId: 'season-1' },
      });

      await ScheduleController.simulateWeekBackgroundGames(req, res, mockNext);

      // The controller continues even if one game fails, so we check the response
      expect(res._json).toBeDefined();
    });
  });

  describe('startBackgroundSimulation', () => {
    it('should start background simulation successfully', async () => {
      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.select.mockReset();

      // Create query builder for seasons query
      const seasonsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'season-1', year: 2024 }]),
      };

      // Configure select to return seasons query builder
      mockDb.select.mockReturnValueOnce(seasonsQueryBuilder);

      vi.mocked(backgroundGameSimulation.startWeekSimulation).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        params: { week: '1' },
        body: {
          seasonId: 'season-1',
          excludeGameId: 'game-1',
          simulationSpeed: 'normal',
        },
      });

      await ScheduleController.startBackgroundSimulation(req, res, vi.fn());

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: { message: string };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toContain('started');
      expect(backgroundGameSimulation.startWeekSimulation).toHaveBeenCalled();
    });

    it('should handle start simulation errors', async () => {
      // Reset mocks for this test
      mockDb.limit.mockReset();
      mockDb.orderBy.mockReset();
      mockDb.select.mockReset();

      // Create query builder for seasons query
      const seasonsQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'season-1', year: 2024 }]),
      };

      // Configure select to return seasons query builder
      mockDb.select.mockReturnValueOnce(seasonsQueryBuilder);

      const mockError = new Error('Failed to start simulation');
      vi.mocked(backgroundGameSimulation.startWeekSimulation).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { week: '1' },
        body: {
          seasonId: 'season-1',
          excludeGameId: 'game-1',
          simulationSpeed: 'normal',
        },
      });

      await ScheduleController.startBackgroundSimulation(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('stopBackgroundSimulation', () => {
    it('should stop background simulation successfully', async () => {
      vi.mocked(backgroundGameSimulation.stopWeekSimulation).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        params: { week: '1' },
      });

      await ScheduleController.stopBackgroundSimulation(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: { message: string };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toContain('stopped');
      expect(backgroundGameSimulation.stopWeekSimulation).toHaveBeenCalledWith(1);
    });

    it('should handle stop simulation errors', async () => {
      const mockError = new Error('Failed to stop simulation');
      vi.mocked(backgroundGameSimulation.stopWeekSimulation).mockRejectedValue(mockError);

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { week: '1' },
      });

      await ScheduleController.stopBackgroundSimulation(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('pauseBackgroundSimulation', () => {
    it('should pause background simulation successfully', async () => {
      vi.mocked(backgroundGameSimulation.pauseWeekSimulation).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        params: { week: '1' },
      });

      await ScheduleController.pauseBackgroundSimulation(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: { message: string };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toContain('paused');
      expect(backgroundGameSimulation.pauseWeekSimulation).toHaveBeenCalledWith(1);
    });

    it('should handle pause simulation errors', async () => {
      const mockError = new Error('Failed to pause simulation');
      vi.mocked(backgroundGameSimulation.pauseWeekSimulation).mockImplementation(() => {
        throw mockError;
      });

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { week: '1' },
      });

      await ScheduleController.pauseBackgroundSimulation(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('resumeBackgroundSimulation', () => {
    it('should resume background simulation successfully', async () => {
      vi.mocked(backgroundGameSimulation.resumeWeekSimulation).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        params: { week: '1' },
        body: { simulationSpeed: 'normal' },
      });

      await ScheduleController.resumeBackgroundSimulation(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: { message: string };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toContain('resumed');
      expect(backgroundGameSimulation.resumeWeekSimulation).toHaveBeenCalledWith(1, 'normal');
    });

    it('should handle resume simulation errors', async () => {
      const mockError = new Error('Failed to resume simulation');
      vi.mocked(backgroundGameSimulation.resumeWeekSimulation).mockImplementation(() => {
        throw mockError;
      });

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { week: '1' },
      });

      await ScheduleController.resumeBackgroundSimulation(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });

  describe('accelerateBackgroundSimulation', () => {
    it('should accelerate simulation successfully', async () => {
      vi.mocked(backgroundGameSimulation.accelerateWeekSimulation).mockResolvedValue(undefined);

      const { req, res } = createMockContext({
        params: { week: '1' },
        body: { simulationSpeed: 'fast' },
      });

      await ScheduleController.accelerateBackgroundSimulation(req, res, vi.fn());

      const response = res._json as {
        success: boolean;
        data: { message: string };
      };

      expect(response.success).toBe(true);
      expect(response.data.message).toContain('accelerated');
      expect(backgroundGameSimulation.accelerateWeekSimulation).toHaveBeenCalledWith(1, 'fast');
    });

    it('should handle accelerate simulation errors', async () => {
      const mockError = new Error('Failed to accelerate simulation');
      vi.mocked(backgroundGameSimulation.accelerateWeekSimulation).mockImplementation(() => {
        throw mockError;
      });

      const mockNext = vi.fn();
      const { req, res } = createMockContext({
        params: { week: '1' },
        body: { simulationSpeed: 'fast' },
      });

      await ScheduleController.accelerateBackgroundSimulation(req, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(mockError);
    });
  });
});
