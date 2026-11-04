import { games, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { recordLiveResolvePlay, useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { and, eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('an interception returned for a touchdown in a background game', () => {
  const restores: Array<() => void> = [];

  afterEach(() => {
    restores.splice(0).forEach((restore) => restore());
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

    // Reaching into the worker is the only way to put a background game on a given play.
    const facade = (
      backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
    ).getInstance();
    const game = await weekGameOf(facade, weekOne[1]!.id);
    await game.play();
    const worker = game.worker;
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
    restores.push(
      useLiveRandom(facade, (id, change) => {
        const rng = new RandomGenerator(seedOf(id, change));
        vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0);
        return rng;
      })
    );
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
    const { resolvePlay, restore } = recordLiveResolvePlay(facade);
    restores.push(restore);
    resolvePlay.mockReturnValueOnce(pickSix);

    await game.play();

    expect(worker.homeScore).toBe(0);
    expect(worker.awayScore).toBe(7);
    expect(worker.lastScoringTeam).toBe('away');
    expect(worker.possession).toBe('home');
  });
});
