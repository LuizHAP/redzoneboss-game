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

describe('background ticks while a play is still being saved', () => {
  let service: WorkerOrchestrationService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new WorkerOrchestrationService(
      gameRepo,
      {} as GameStateService,
      {} as PlayExecutionService
    );
  });

  afterEach(async () => {
    const stopping = service.stopWeekSimulation(1);
    await vi.advanceTimersByTimeAsync(2000);
    await stopping;
    vi.useRealTimers();
  });

  it('never runs two plays of the same game at once', async () => {
    let running = 0;
    let mostAtOnce = 0;
    let played = 0;
    service.setPlayCallback(async () => {
      running++;
      mostAtOnce = Math.max(mostAtOnce, running);
      // Longer than the 500 ms between ticks, as a slow database round trip can be.
      await new Promise((resolve) => setTimeout(resolve, 1200));
      running--;
      played++;
    });

    await service.startWeekSimulation(1, 's1', 'other-game', 'fast');
    await vi.advanceTimersByTimeAsync(5000);

    expect(played).toBeGreaterThan(1);
    expect(mostAtOnce).toBe(1);
  });
});
