/**
 * Tests for GameStateService
 */

import { describe, it, expect, beforeEach } from 'vitest';

import { GameStateService } from '../GameStateService';
import type { PlayResult } from '../types';

import type { IGameRepository } from '@/repositories/game/IGameRepository';

const mockGameRepo = {
  findById: async (id: string) => ({
    id,
    status: 'scheduled' as const,
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '15:00',
    homeTeamId: 'team-home',
    awayTeamId: 'team-away',
    seasonId: 'season-1',
    week: 1,
  }),
} as unknown as IGameRepository;

describe('GameStateService', () => {
  let service: GameStateService;

  beforeEach(() => {
    service = new GameStateService(mockGameRepo);
  });

  describe('createGameState', () => {
    it('should initialize game state correctly', async () => {
      const state = await service.createGameState('game-1');

      expect(state.gameId).toBe('game-1');
      expect(state.quarter).toBe(1);
      expect(state.timeRemaining).toBe(900);
      expect(state.homeScore).toBe(0);
      expect(state.awayScore).toBe(0);
      expect(state.down).toBe(1);
      expect(state.distance).toBe(10);
      expect(state.yardLine).toBe(20);
      expect(['home', 'away']).toContain(state.possession);
    });
  });

  describe('updateGameState', () => {
    it('should advance down correctly when getting first down', async () => {
      const state = await service.createGameState('game-1');
      const playResult: PlayResult = {
        yards: 15,
        result: 'run',
        points: 0,
        description: 'Run for 15 yards',
        timeElapsed: 30,
      };

      const updated = service.updateGameState(state, playResult);

      expect(updated.down).toBe(1);
      expect(updated.distance).toBe(10);
    });

    it('should score touchdown correctly', async () => {
      const state = await service.createGameState('game-1');
      state.possession = 'home';
      const playResult: PlayResult = {
        yards: 80,
        result: 'touchdown',
        points: 6,
        description: '80 yard touchdown',
        timeElapsed: 10,
      };

      const updated = service.updateGameState(state, playResult);

      expect(updated.homeScore).toBe(6);
      expect(updated.awayScore).toBe(0);
    });

    it('should handle quarter transitions', async () => {
      const state = await service.createGameState('game-1');
      state.timeRemaining = 10;
      state.quarter = 1;
      const playResult: PlayResult = {
        yards: 5,
        result: 'run',
        points: 0,
        description: 'Run',
        timeElapsed: 15,
      };

      const updated = service.updateGameState(state, playResult);

      expect(updated.quarter).toBe(2);
      expect(updated.timeRemaining).toBe(900);
    });
  });

  describe('isGameComplete', () => {
    it('should return true at final whistle', async () => {
      const state = await service.createGameState('game-1');
      state.quarter = 4;
      state.timeRemaining = 0;

      expect(service.isGameComplete(state)).toBe(true);
    });

    it('should return false during game', async () => {
      const state = await service.createGameState('game-1');
      state.quarter = 2;
      state.timeRemaining = 300;

      expect(service.isGameComplete(state)).toBe(false);
    });
  });
});
