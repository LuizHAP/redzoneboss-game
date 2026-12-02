import { games, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import type { Situation } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { positionAt } from '../../../domains/playSketch/sketchKeys';

const FOURTH_DOWN: Partial<Situation> = {
  quarter: 2,
  timeRemaining: 780,
  down: 4,
  distance: 6,
  homeScore: 0,
  awayScore: 0,
};

let gameId: string;
let facade: BackgroundGameSimulationFacade;
const restores: Array<() => void> = [];

beforeAll(async () => {
  const db = await initTestDatabase();
  const season = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, season.id), eq(games.week, 1)))
      .limit(1)
  )[0]!.id;
  await backgroundGameSimulation.executeLivePlay(gameId, 'run');
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterEach(() => {
  restores.splice(0).forEach((restore) => restore());
});

async function kick(kind: 'punt' | 'field_goal', yardLine: number, seed: number) {
  await editLiveSituation(gameId, { ...FOURTH_DOWN, yardLine });
  restores.push(useLiveRandom(facade, () => new RandomGenerator(seed)));
  return backgroundGameSimulation.executeLivePlay(gameId, kind, kind);
}

describe('a live punt', () => {
  it('carries a sketch of its punter that ends where the path and the next snap do', async () => {
    let returned = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const { play, gameState } = await kick('punt', 40, seed);
      expect(play.playType).toBe('punt');
      const sketch = play.sketch!;
      expect(sketch.formation).toBe('punt');
      const punter = sketch.named.find((n) => n.role === 'punter')!;
      expect(sketch.players.find((p) => p.id === punter.id)!.name).toContain(
        play.playerName!.split(' ').at(-1)!
      );
      const last = play.path!.segments.at(-1)!;
      const end = positionAt(sketch.ball, sketch.endT).x;
      if (play.description.includes('Touchback')) expect(end).toBeGreaterThanOrEqual(last.to);
      else expect(end).toBeCloseTo(last.to, 1);
      if (play.result === 'punt' && last.kind === 'ground') {
        returned += 1;
        expect(positionAt(sketch.ball, sketch.endT).x).toBeCloseTo(100 - gameState.yardLine, 1);
      }
    }
    expect(returned).toBeGreaterThan(0);
  });
});

describe('a live field goal', () => {
  it('carries a sketch of its kicker that ends on the end line or at the line when blocked', async () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      const { play } = await kick('field_goal', 75, seed);
      if (play.playType !== 'field_goal') continue;
      const sketch = play.sketch!;
      expect(sketch.formation).toBe('field_goal');
      const kicker = sketch.named.find((n) => n.role === 'kicker')!;
      expect(sketch.players.find((p) => p.id === kicker.id)!.name).toContain(
        play.playerName!.split(' ').at(-1)!
      );
      const first = play.path!.segments[0]!;
      expect(positionAt(sketch.ball, sketch.air![1]).x).toBe(first.to);
      seen.add(play.result);
    }
    expect(seen.size).toBeGreaterThan(0);
  });
});
