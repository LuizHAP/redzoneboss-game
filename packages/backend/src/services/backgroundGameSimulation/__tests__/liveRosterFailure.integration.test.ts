import { games, plays, seasons } from '@endzone/database/schema/schema';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';

import { initTestDatabase } from '@/tests/testDatabase';

vi.mock('@/simulation/simulationService', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/simulation/simulationService')>();
  return {
    ...original,
    prepareTeamRoster: vi.fn(() => Promise.reject(new Error('roster unavailable'))),
  };
});

describe('a live game whose rosters cannot load', () => {
  // Without the rosters the old code played on with rules that ignore the game's seed.
  it('fails the snap and plays nothing', async () => {
    const db = await initTestDatabase();
    const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
    const [game] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)))
      .limit(1);
    const facade = (
      backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
    ).getInstance();

    await expect(facade.executeLivePlay(game!.id, 'auto')).rejects.toThrow('roster unavailable');

    expect(await db.select().from(plays).where(eq(plays.gameId, game!.id))).toEqual([]);
  });
});
