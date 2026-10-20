/**
 * Games Controller Tests
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import * as gamesController from './gamesController';

import { getDatabase, initDatabase } from '@/db/connection';
import { createMockContext } from '@/tests/helpers/helpers';

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@endzone/database/schema/schema', () => ({
  games: { id: 'id' },
  teams: { id: 'id' },
  stadiums: { id: 'id' },
  plays: { id: 'id' },
}));

vi.mock('@endzone/league/services/gameBoxScore/loadGameBoxScore', () => ({
  loadGameBoxScore: vi.fn().mockResolvedValue(null),
}));

describe('Games Controller', () => {
  let mockDb: {
    select: Mock;
    from: Mock;
    where: Mock;
    limit: Mock;
    orderBy: Mock;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
      orderBy: vi.fn().mockResolvedValue([]),
    };

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  describe('getGameById', () => {
    it('should return game by ID', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-123' },
      });

      mockDb.limit.mockResolvedValueOnce([
        {
          id: 'game-123',
          homeTeamId: 'team-1',
          awayTeamId: 'team-2',
          homeScore: 24,
          awayScore: 21,
          quarter: 4,
          time: '2:30',
          status: 'playing',
        },
      ]);

      await gamesController.getGameById(req, res);

      const resJson = res._json as { success: boolean; data: { id: string } };
      expect(resJson).toBeDefined();
      expect(resJson.success).toBe(true);
      expect(resJson.data.id).toBe('game-123');
    });

    it('should throw NotFoundError when game does not exist', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-999' },
      });

      mockDb.limit.mockResolvedValueOnce([]);

      await expect(gamesController.getGameById(req, res)).rejects.toThrow();
    });

    it('should throw error when database not initialized', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-123' },
      });

      (getDatabase as Mock).mockReturnValue(null);

      await expect(gamesController.getGameById(req, res)).rejects.toThrow(
        'Database not initialized'
      );
    });
  });

  describe('getGameDetails', () => {
    it('should return game with team and stadium details', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-123' },
      });

      mockDb.limit
        .mockResolvedValueOnce([
          {
            id: 'game-123',
            homeTeamId: 'team-1',
            awayTeamId: 'team-2',
            stadiumId: 'stadium-1',
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'team-1',
            name: 'Home Team',
            city: 'Home City',
            abbreviation: 'HOM',
            conference: 'AFC',
            division: 'East',
            primaryColor: '#FF0000',
            secondaryColor: '#FFFFFF',
            logoUrl: '/home.png',
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'team-2',
            name: 'Away Team',
            city: 'Away City',
            abbreviation: 'AWY',
            conference: 'NFC',
            division: 'West',
            primaryColor: '#0000FF',
            secondaryColor: '#000000',
            logoUrl: '/away.png',
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'stadium-1',
            name: 'Stadium Name',
            city: 'Stadium City',
          },
        ]);

      await gamesController.getGameDetails(req, res);

      const resJson = res._json as {
        success: boolean;
        data: { homeTeam: { name: string }; awayTeam: { name: string } };
      };
      expect(resJson).toBeDefined();
      expect(resJson.success).toBe(true);
      expect(resJson.data.homeTeam).toBeDefined();
      expect(resJson.data.awayTeam).toBeDefined();
      expect(resJson.data.homeTeam.name).toBe('Home Team');
      expect(resJson.data.awayTeam.name).toBe('Away Team');
    });

    it('should throw NotFoundError when game does not exist', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-999' },
      });

      mockDb.limit.mockResolvedValueOnce([]);

      await expect(gamesController.getGameDetails(req, res)).rejects.toThrow();
    });

    it('should handle missing team and stadium data', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-123' },
      });

      mockDb.limit
        .mockResolvedValueOnce([
          { id: 'game-123', homeTeamId: 'team-1', awayTeamId: 'team-2', stadiumId: 'stadium-1' },
        ])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      await gamesController.getGameDetails(req, res);

      const resJson = res._json as {
        success: boolean;
        data: { homeTeam: unknown; awayTeam: unknown; stadium: unknown };
      };
      expect(resJson.success).toBe(true);
      expect(resJson.data.homeTeam).toBeNull();
      expect(resJson.data.awayTeam).toBeNull();
      expect(resJson.data.stadium).toBeNull();
    });
  });

  describe('getGamePlays', () => {
    it('should return plays for a game', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-123' },
      });

      mockDb.limit.mockResolvedValueOnce([{ id: 'game-123' }]);
      mockDb.orderBy.mockResolvedValueOnce([
        {
          id: 'play-1',
          quarter: 1,
          time: '15:00',
          down: 1,
          distance: 10,
          yardLine: 25,
          playType: 'run',
          result: 'gain',
          yardsGained: 5,
          playerId: 'player-1',
          secondaryPlayerId: null,
          description: 'Run for 5 yards',
          teamId: 'team-1',
          isScoring: false,
        },
        {
          id: 'play-2',
          quarter: 1,
          time: '14:30',
          down: 2,
          distance: 5,
          yardLine: 30,
          playType: 'pass',
          result: 'complete',
          yardsGained: 15,
          playerId: 'player-2',
          secondaryPlayerId: 'player-3',
          description: 'Pass complete for 15 yards',
          teamId: 'team-1',
          isScoring: false,
        },
      ]);

      await gamesController.getGamePlays(req, res);

      const resJson = res._json as {
        success: boolean;
        data: { plays: unknown[]; totalPlays: number; gameId: string };
      };
      expect(resJson).toBeDefined();
      expect(resJson.success).toBe(true);
      expect(resJson.data.plays).toHaveLength(2);
      expect(resJson.data.totalPlays).toBe(2);
      expect(resJson.data.gameId).toBe('game-123');
    });

    it('should throw NotFoundError when game does not exist', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-999' },
      });

      mockDb.limit.mockResolvedValueOnce([]);

      await expect(gamesController.getGamePlays(req, res)).rejects.toThrow();
    });

    it('should return empty plays array when game has no plays', async () => {
      const { req, res } = createMockContext({
        params: { gameId: 'game-123' },
      });

      mockDb.limit.mockResolvedValueOnce([{ id: 'game-123' }]);
      mockDb.orderBy.mockResolvedValueOnce([]);

      await gamesController.getGamePlays(req, res);

      const resJson = res._json as {
        success: boolean;
        data: { plays: unknown[]; totalPlays: number };
      };
      expect(resJson.success).toBe(true);
      expect(resJson.data.plays).toHaveLength(0);
      expect(resJson.data.totalPlays).toBe(0);
    });
  });
});
