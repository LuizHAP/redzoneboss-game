/**
 * Tests for LiveGameService
 */

import { describe, it, expect, beforeEach } from 'vitest';

import { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';

import type { Game } from '@/db/schema/games';
import type { IGameRepository } from '@/repositories/game/iGameRepository';
import { RandomGenerator } from '@/simulation/randomGenerator';

const mockGame: Game = {
  id: 'game-1',
  homeTeamId: 'team-home',
  awayTeamId: 'team-away',
  stadiumId: 'stadium-1',
  seasonId: 'season-1',
  scheduledDate: '2026-02-05',
  week: 1,
  status: 'scheduled',
  homeScore: 0,
  awayScore: 0,
  quarter: 1,
  timeRemaining: '15:00',
  possession: 'team-home',
  createdAt: '2026-02-05T00:00:00Z',
  updatedAt: '2026-02-05T00:00:00Z',
};

const mockGameRepo = {
  findById: async (id: string) => {
    if (id === 'game-1') return mockGame;
    return null;
  },
} as unknown as IGameRepository;

describe('LiveGameService', () => {
  let service: LiveGameService;

  beforeEach(() => {
    service = new LiveGameService(mockGameRepo);
  });

  describe('getState', () => {
    it('should return undefined for non-existent game', () => {
      const result = service.getState('non-existent');

      expect(result).toBeUndefined();
    });

    it('should return live game state for existing game', async () => {
      await service.initializeGame('game-1');
      const result = service.getState('game-1');

      expect(result).toBeDefined();
      expect(result?.game.id).toBe('game-1');
      expect(result?.worker.gameId).toBe('game-1');
    });
  });

  describe('initializeGame', () => {
    it('should create live game state from database', async () => {
      const result = await service.initializeGame('game-1');

      expect(result).toBeDefined();
      expect(result.game.id).toBe('game-1');
      expect(result.worker.gameId).toBe('game-1');
      expect(result.worker.homeTeamId).toBe('team-home');
      expect(result.worker.awayTeamId).toBe('team-away');
      expect(result.worker.quarter).toBe(1);
      expect(result.worker.timeRemaining).toBe(900);
      expect(result.worker.homeScore).toBe(0);
      expect(result.worker.awayScore).toBe(0);
      expect(result.lastUpdated).toBeInstanceOf(Date);
    });

    it('should throw error for game not found in database', async () => {
      await expect(service.initializeGame('non-existent')).rejects.toThrow(
        'Game non-existent not found'
      );
    });

    it('should store game in live games map', async () => {
      await service.initializeGame('game-1');

      const result = service.getState('game-1');
      expect(result).toBeDefined();
    });
  });

  describe('updateState', () => {
    it('should update existing worker state', async () => {
      await service.initializeGame('game-1');

      const updatedWorker: BackgroundGameWorker = {
        ...service.getState('game-1')!.worker,
        homeScore: 7,
        awayScore: 3,
        quarter: 2,
      };

      service.updateState('game-1', updatedWorker);

      const result = service.getState('game-1');
      expect(result?.worker.homeScore).toBe(7);
      expect(result?.worker.awayScore).toBe(3);
      expect(result?.worker.quarter).toBe(2);
      expect(result?.lastUpdated).toBeInstanceOf(Date);
    });

    it('should throw error for game not found in live games', async () => {
      const worker: BackgroundGameWorker = {
        gameId: 'non-existent',
        intervalId: null,
        rng: new RandomGenerator(1),
        homeTeamId: 'team-home',
        awayTeamId: 'team-away',
        seasonId: 'season-1',
        week: 1,
        homeScore: 0,
        awayScore: 0,
        quarter: 1,
        timeRemaining: 900,
        down: 1,
        distance: 10,
        yardLine: 20,
        possession: 'home',
        isCompleted: false,
        playCount: 0,
        lastUpdate: new Date(),
        playersWithStats: new Set<string>(),
        playerNames: new Map(),
        playerOVRs: new Map(),
        homeStats: {
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          fieldGoalsMade: 0,
          fieldGoalsAttempted: 0,
          turnovers: 0,
          firstDowns: 0,
          thirdDownConversions: 0,
          thirdDownAttempts: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
          possessions: 0,
        },
        awayStats: {
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          fieldGoalsMade: 0,
          fieldGoalsAttempted: 0,
          turnovers: 0,
          firstDowns: 0,
          thirdDownConversions: 0,
          thirdDownAttempts: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
          possessions: 0,
        },
        // Overtime tracking
        isOvertime: false,
        overtimeNumber: 0,
        homeTeamHasPossessedInOT: false,
        awayTeamHasPossessedInOT: false,
      };

      expect(() => service.updateState('non-existent', worker)).toThrow(
        'Game non-existent not found in live games'
      );
    });
  });

  describe('cleanup', () => {
    it('should remove game from live games', async () => {
      await service.initializeGame('game-1');

      expect(service.getState('game-1')).toBeDefined();

      service.cleanup('game-1');

      expect(service.getState('game-1')).toBeUndefined();
    });

    it('should not throw error for non-existent game', () => {
      expect(() => service.cleanup('non-existent')).not.toThrow();
    });
  });

  describe('getAllGames', () => {
    it('should return all active live games', async () => {
      await service.initializeGame('game-1');

      const allGames = service.getAllGames();

      expect(allGames.size).toBe(1);
      expect(allGames.get('game-1')).toBeDefined();
    });

    it('should return empty map when no games active', () => {
      const allGames = service.getAllGames();

      expect(allGames.size).toBe(0);
    });

    it('should return multiple games', async () => {
      // Create a second mock game
      const mockGame2: Game = { ...mockGame, id: 'game-2' };
      const mockGameRepo2 = {
        findById: async (id: string) => {
          if (id === 'game-1') return mockGame;
          if (id === 'game-2') return mockGame2;
          return null;
        },
      } as unknown as IGameRepository;

      const service2 = new LiveGameService(mockGameRepo2);

      await service2.initializeGame('game-1');
      await service2.initializeGame('game-2');

      const allGames = service2.getAllGames();

      expect(allGames.size).toBe(2);
      expect(allGames.get('game-1')).toBeDefined();
      expect(allGames.get('game-2')).toBeDefined();
    });
  });
});
