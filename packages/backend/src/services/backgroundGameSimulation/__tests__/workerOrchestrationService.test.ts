/**
 * Tests for WorkerOrchestrationService
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import type { GameStateService } from '../gameStateService';
import type { PlayExecutionService } from '../playExecutionService';
import { WorkerOrchestrationService } from '../workerOrchestrationService';

import type { IGameRepository } from '@/repositories/game/iGameRepository';

const mockGameRepo = {
  findByWeek: async () => [
    {
      id: 'game-1',
      homeTeamId: 'h1',
      awayTeamId: 'a1',
      status: 'scheduled' as const,
      seasonId: 's1',
      week: 1,
    },
    {
      id: 'game-2',
      homeTeamId: 'h2',
      awayTeamId: 'a2',
      status: 'scheduled' as const,
      seasonId: 's1',
      week: 1,
    },
  ],
} as unknown as IGameRepository;

const mockGameStateSvc = {} as unknown as GameStateService;
const mockPlayExecSvc = {} as unknown as PlayExecutionService;

describe('WorkerOrchestrationService', () => {
  let service: WorkerOrchestrationService;
  let callbackSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new WorkerOrchestrationService(mockGameRepo, mockGameStateSvc, mockPlayExecSvc);
    callbackSpy = vi.fn();
    service.setPlayCallback(callbackSpy);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('startWeekSimulation', () => {
    it('should create workers for all games', async () => {
      await service.startWeekSimulation(1, 's1', 'game-3', 'normal');

      expect(service.getActiveWorkerCount()).toBe(2);
      expect(service.getWorker('game-1')).toBeDefined();
      expect(service.getWorker('game-2')).toBeDefined();
    });
  });

  describe('pauseGame', () => {
    it('should clear interval for specific game', async () => {
      await service.startWeekSimulation(1, 's1', 'game-3', 'normal');
      const worker = service.getWorker('game-1');
      const initialInterval = worker?.intervalId;

      service.pauseGame('game-1');

      const pausedWorker = service.getWorker('game-1');
      expect(pausedWorker?.intervalId).toBeNull();
      expect(initialInterval).not.toBe(pausedWorker?.intervalId);
    });
  });

  describe('resumeGame', () => {
    it('should restart interval with new speed', async () => {
      await service.startWeekSimulation(1, 's1', 'game-3', 'normal');
      service.pauseGame('game-1');

      service.resumeGame('game-1', 'fast');

      const worker = service.getWorker('game-1');
      expect(worker?.intervalId).not.toBeNull();
    });
  });

  describe('stopWeekSimulation', () => {
    it('should clear all intervals', async () => {
      await service.startWeekSimulation(1, 's1', 'game-3', 'normal');

      await service.stopWeekSimulation(1);

      expect(service.getActiveWorkerCount()).toBe(0);
    });
  });

  describe('getGameStatus', () => {
    it('should return current game state', async () => {
      await service.startWeekSimulation(1, 's1', 'game-3', 'normal');

      const status = service.getGameStatus('game-1');

      expect(status).not.toBeNull();
      expect(status?.gameId).toBe('game-1');
      expect(status?.homeScore).toBe(0);
      expect(status?.awayScore).toBe(0);
      expect(status?.quarter).toBe(1);
      expect(status?.status).toBe('in_progress');
    });
  });
});

describe('WorkerOrchestrationService when a background play fails', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('catches the failure instead of leaving an unhandled rejection that kills the server', async () => {
    vi.useRealTimers();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    const service = new WorkerOrchestrationService(mockGameRepo, mockGameStateSvc, mockPlayExecSvc);
    service.setPlayCallback(() => Promise.reject(new Error('FOREIGN KEY constraint failed')));

    try {
      await service.startWeekSimulation(1, 's1', 'game-3', 'fast');
      await vi.advanceTimersByTimeAsync(500);
      await new Promise((resolve) => setImmediate(resolve));

      expect(unhandled).toEqual([]);
    } finally {
      await service.stopWeekSimulation(1);
      process.off('unhandledRejection', onUnhandled);
    }
  });
});
