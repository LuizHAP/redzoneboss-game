import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { GameStateService } from '../gameStateService';
import type { PlayExecutionService } from '../playExecutionService';
import { WorkerOrchestrationService } from '../workerOrchestrationService';

import type { IGameRepository } from '@/repositories/game/iGameRepository';

const gameRepo = {
  findByWeek: async () => [
    {
      id: 'game-1',
      homeTeamId: 'h1',
      awayTeamId: 'a1',
      status: 'scheduled' as const,
      seasonId: 's1',
      week: 1,
    },
  ],
} as unknown as IGameRepository;

describe('stopping background games while a play is being saved', () => {
  let service: WorkerOrchestrationService;
  let finished: number;

  beforeEach(async () => {
    vi.useFakeTimers();
    service = new WorkerOrchestrationService(
      gameRepo,
      {} as GameStateService,
      {} as PlayExecutionService
    );
    finished = 0;
    service.setPlayCallback(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      finished++;
    });
    await service.startWeekSimulation(1, 's1', 'other-game', 'fast');
    // The first tick fires at 500 ms; its play is still being saved at 600 ms.
    await vi.advanceTimersByTimeAsync(600);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['the week', (svc: WorkerOrchestrationService) => svc.stopWeekSimulation(1)],
    ['everything', (svc: WorkerOrchestrationService) => svc.stopAll()],
  ])('stopping %s waits for that play, and no play starts after it', async (_, stop) => {
    let stopped = false;
    const stopping = Promise.resolve(stop(service)).then(() => {
      stopped = true;
    });

    await vi.advanceTimersByTimeAsync(100);
    expect(stopped).toBe(false);

    await vi.advanceTimersByTimeAsync(200);
    await stopping;
    expect(finished).toBe(1);

    await vi.advanceTimersByTimeAsync(3000);
    expect(finished).toBe(1);
  });
});
