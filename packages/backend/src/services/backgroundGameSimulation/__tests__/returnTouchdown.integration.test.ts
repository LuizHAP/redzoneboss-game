import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { and, eq } from 'drizzle-orm';
import { afterAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('an interception returned for a touchdown in a background game', () => {
  afterAll(async () => {
    await backgroundGameSimulation.stopAll();
    vi.useRealTimers();
  });

  // The extra point and the kickoff after it went to the team that threw the interception.
  it('scores for the defense, which converts and kicks off to the offense', async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const weekOne = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekOne[0]!.id, 'slow');

    // Reaching into the worker is the only way to put a background game on a given play.
    const facade = (
      backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
    ).getInstance();
    const orchestration = (
      facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
    ).workerOrchestrationService;
    const gameId = weekOne[1]!.id;
    await facade.executeBackgroundPlay(gameId);
    const worker = orchestration.getWorker(gameId)!;
    Object.assign(worker, {
      quarter: 2,
      timeRemaining: 600,
      possession: 'home',
      down: 1,
      distance: 10,
      yardLine: 40,
      homeScore: 0,
      awayScore: 0,
    });
    // Every roll that can succeed does, so the extra point is good.
    vi.spyOn(worker.rng!, 'rollSuccess').mockImplementation((probability) => probability > 0);
    const pickSix: PlayOutcome = {
      playType: 'pass',
      result: 'interception',
      yardsGained: 0,
      isFirstDown: false,
      isTurnover: true,
      isScoring: true,
      scoringType: 'touchdown',
      pointsScored: 6,
      scoringTeamId: worker.awayTeamId,
      description: "QB's pass intended for WR1 INTERCEPTED! CB returns it for a TOUCHDOWN!",
      timeElapsed: 8,
    };
    vi.spyOn(worker.sharedPlayGen!, 'resolvePlay').mockReturnValueOnce(pickSix);

    await facade.executeBackgroundPlay(gameId);

    expect(worker.homeScore).toBe(0);
    expect(worker.awayScore).toBe(7);
    expect(worker.lastScoringTeam).toBe('away');
    expect(worker.possession).toBe('home');
  });
});
