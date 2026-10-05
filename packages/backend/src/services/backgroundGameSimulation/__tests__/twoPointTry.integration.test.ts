import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { LiveGameService } from '../liveGameService';

import { getSqlite } from '@/db/connection';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

let gameId: string;
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  )[0]!.id;
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

const playTypesAfter = (rowsBefore: number) =>
  (
    getSqlite()!
      .prepare('SELECT play_type FROM plays WHERE game_id = ? ORDER BY rowid')
      .all(gameId) as Array<{ play_type: string }>
  )
    .slice(rowsBefore)
    .map((row) => row.play_type);

describe('the try after a touchdown in a live game', () => {
  // Live and background games always kicked the extra point, even down 8 late in the game.
  it('goes for two when a 4th-quarter touchdown leaves the team 2 behind', async () => {
    await facade.executeLivePlay(gameId, 'auto');
    const { worker } = (
      facade as unknown as { liveGameService: LiveGameService }
    ).liveGameService.getState(gameId)!;
    // Likely rolls succeed, so the run usually scores; when it comes up short, or penalties
    // (rolled on their own stream) flag it, the test runs it again.
    vi.spyOn(worker.rng!, 'rollSuccess').mockImplementation((probability) => probability > 0.5);

    let rows: string[] = [];
    for (let attempt = 0; attempt < 20 && !rows.includes('run'); attempt++) {
      Object.assign(worker, {
        quarter: 4,
        timeRemaining: 300,
        possession: 'home',
        down: 1,
        distance: 1,
        yardLine: 99,
        homeScore: 0,
        awayScore: 8,
      });
      const before = (
        getSqlite()!.prepare('SELECT COUNT(*) AS n FROM plays WHERE game_id = ?').get(gameId) as {
          n: number;
        }
      ).n;
      await facade.executeLivePlay(gameId, 'run');
      rows = playTypesAfter(before);
      if (!rows.includes('two_point_conversion') && !rows.includes('extra_point')) rows = [];
    }

    expect(rows.slice(0, 3)).toEqual(['run', 'two_point_conversion', 'kickoff']);
  });
});
