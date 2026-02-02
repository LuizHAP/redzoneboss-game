/**
 * Roster Controller Tests
 */

import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createMockContext } from '@/tests/helpers';

vi.mock('@/db/connection', () => ({
  getDatabase: vi.fn(),
  initDatabase: vi.fn(),
}));

vi.mock('@/db/schema', () => ({
  teams: { id: 'id' },
  players: { id: 'id' },
  playerStatuses: ['active', 'inactive', 'injured_reserve', 'practice_squad', 'free_agent'],
}));

import { getDatabase, initDatabase } from '@/db/connection';
import { RosterController } from './index';

describe('RosterController', () => {
  let mockDb: unknown;

  beforeEach(() => {
    vi.clearAllMocks();

    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      run: vi.fn().mockResolvedValue(undefined),
    };

    (getDatabase as Mock).mockReturnValue(mockDb);
    (initDatabase as Mock).mockImplementation(() => {});
  });

  describe('getTeamRoster', () => {
    it('should throw NotFoundError when team does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.getTeamRoster(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });

    it('should handle empty roster', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'team-1', name: 'Team', abbreviation: 'TAM', city: 'City' },
      ]);
      (mockDb as { orderBy: Mock }).orderBy.mockResolvedValueOnce([]);

      await RosterController.getTeamRoster(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect((res._json as { data: { roster: { all: unknown[] } } }).data.roster.all).toHaveLength(
        0
      );
      expect(
        (res._json as { data: { rosterCounts: { total: number } } }).data.rosterCounts.total
      ).toBe(0);
    });
  });

  describe('updatePlayerStatus', () => {
    it('should validate status parameter', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1', playerId: 'player-1' },
        body: { status: 'invalid_status' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'team-1' }]);

      await RosterController.updatePlayerStatus(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });

    it('should throw error when team not found', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999', playerId: 'player-1' },
        body: { status: 'active' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.updatePlayerStatus(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });

  describe('getTeamLineup', () => {
    it('should throw NotFoundError when team does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.getTeamLineup(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });

    it('should handle empty lineup', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([{ id: 'team-1', name: 'Team' }]);
      (mockDb as { orderBy: Mock }).orderBy.mockResolvedValueOnce([]);

      await RosterController.getTeamLineup(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect(
        (res._json as { data: { lineup: { starters: unknown[] } } }).data.lineup.starters
      ).toHaveLength(0);
      expect(
        (res._json as { data: { counts: { totalActive: number } } }).data.counts.totalActive
      ).toBe(0);
    });
  });

  describe('updateTeamLineup', () => {
    it('should validate input parameters', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: {},
      });

      await RosterController.updateTeamLineup(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain('Must provide');
    });

    it('should throw NotFoundError when team does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999' },
        body: { starterIds: ['player-1'] },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.updateTeamLineup(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });

  describe('signPlayer', () => {
    it('should validate required fields', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: { salary: 5000000 },
      });

      await RosterController.signPlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain('playerId is required');
    });

    it('should validate salary amount', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: { playerId: 'player-1', salary: -1000, contractYears: 4 },
      });

      await RosterController.signPlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain('Valid salary is required');
    });

    it('should validate contract years', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: { playerId: 'player-1', salary: 5000000, contractYears: 0 },
      });

      await RosterController.signPlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain(
        'Valid contractYears is required'
      );
    });
  });

  describe('releasePlayer', () => {
    it('should validate playerId', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: {},
      });

      await RosterController.releasePlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain('playerId is required');
    });

    it('should throw NotFoundError when team does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999' },
        body: { playerId: 'player-1' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.releasePlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });

  describe('tradePlayer', () => {
    it('should validate required fields', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: {},
      });

      await RosterController.tradePlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain('targetTeamId is required');
    });

    it('should validate player ID arrays', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
        body: {
          targetTeamId: 'team-2',
          outgoingPlayerIds: [],
          incomingPlayerIds: ['player-2'],
        },
      });

      await RosterController.tradePlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
      expect((next as { error?: Error }).error?.message).toContain('non-empty array');
    });

    it('should throw NotFoundError when source team does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999' },
        body: {
          targetTeamId: 'team-2',
          outgoingPlayerIds: ['player-1'],
          incomingPlayerIds: ['player-2'],
        },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.tradePlayer(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });
  });

  describe('getFreeAgents', () => {
    it('should return free agents', async () => {
      const { req, res, next } = createMockContext({
        params: {},
        query: {},
      });

      (mockDb as { orderBy: Mock }).orderBy.mockResolvedValueOnce([
        { id: 'player-1', firstName: 'John', lastName: 'Doe', position: 'QB', overallRating: 85 },
        { id: 'player-2', firstName: 'Jane', lastName: 'Smith', position: 'RB', overallRating: 80 },
      ]);

      await RosterController.getFreeAgents(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect((res._json as { data: { freeAgents: unknown[] } }).data.freeAgents).toHaveLength(2);
      expect(
        (res._json as { data: { byPosition: { QB: unknown } } }).data.byPosition.QB
      ).toBeDefined();
      expect(
        (res._json as { data: { byPosition: { RB: unknown } } }).data.byPosition.RB
      ).toBeDefined();
    });

    it('should filter by position', async () => {
      const { req, res, next } = createMockContext({
        params: {},
        query: { position: 'QB' },
      });

      (mockDb as { orderBy: Mock }).orderBy.mockResolvedValueOnce([
        { id: 'player-1', firstName: 'John', lastName: 'Doe', position: 'QB', overallRating: 85 },
        { id: 'player-2', firstName: 'Jane', lastName: 'Smith', position: 'RB', overallRating: 80 },
      ]);

      await RosterController.getFreeAgents(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect((res._json as { data: { freeAgents: unknown[] } }).data.freeAgents).toHaveLength(1);
      expect(
        (res._json as { data: { freeAgents: { position: string }[] } }).data.freeAgents[0].position
      ).toBe('QB');
    });

    it('should handle empty free agent list', async () => {
      const { req, res, next } = createMockContext({
        params: {},
        query: {},
      });

      (mockDb as { orderBy: Mock }).orderBy.mockResolvedValueOnce([]);

      await RosterController.getFreeAgents(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect((res._json as { data: { freeAgents: unknown[] } }).data.freeAgents).toHaveLength(0);
      expect((res._json as { data: { count: number } }).data.count).toBe(0);
    });
  });

  describe('getSalaryCap', () => {
    it('should throw NotFoundError when team does not exist', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-999' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([]);

      await RosterController.getSalaryCap(req, res, next);

      expect((next as { error?: Error }).error).toBeDefined();
    });

    it('should handle team with no players', async () => {
      const { req, res, next } = createMockContext({
        params: { teamId: 'team-1' },
      });

      (mockDb as { limit: Mock }).limit.mockResolvedValueOnce([
        { id: 'team-1', name: 'Team', city: 'City' },
      ]);
      (mockDb as { orderBy: Mock }).orderBy.mockResolvedValueOnce([]);

      await RosterController.getSalaryCap(req, res, next);

      expect((res._json as { success: boolean }).success).toBe(true);
      expect(
        (res._json as { data: { salaryCap: { totalCommitted: number } } }).data.salaryCap
          .totalCommitted
      ).toBe(0);
      expect(
        (res._json as { data: { salaryCap: { capSpace: number } } }).data.salaryCap.capSpace
      ).toBe(255400000);
      expect(
        (res._json as { data: { playerContracts: unknown[] } }).data.playerContracts
      ).toHaveLength(0);
    });
  });
});
