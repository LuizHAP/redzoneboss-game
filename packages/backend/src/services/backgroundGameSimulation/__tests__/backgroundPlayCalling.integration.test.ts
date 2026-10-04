import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { getSqlite } from '@/db/connection';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

const PASSES = ['pass', 'screen', 'play_action'];
const RUNS = ['run', 'draw', 'qb_sneak'];

describe('play calling in background games', () => {
  const playTypes: string[] = [];
  let gamesPlayed = 0;

  beforeAll(async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const weekGames = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekGames[0]!.id, 'slow');
    try {
      await backgroundGameSimulation.accelerateWeekSimulation(1, seasonId);
    } finally {
      await backgroundGameSimulation.stopAll();
      vi.useRealTimers();
    }

    for (const game of weekGames.slice(1)) {
      const rows = getSqlite()!
        .prepare('SELECT play_type FROM plays WHERE game_id = ?')
        .all(game.id) as Array<{ play_type: string }>;
      playTypes.push(...rows.map((row) => row.play_type));
      gamesPlayed++;
    }
  });

  // They sneaked the QB on 5% of plays whatever the distance, 1st & 10 included.
  it('keeps QB sneaks for short yardage', () => {
    const sneaks = playTypes.filter((type) => type === 'qb_sneak').length;
    expect(sneaks / gamesPlayed).toBeLessThanOrEqual(2);
  });

  // NFL offenses pass on more than half their snaps; these games ran on about 58%.
  it('passes on at least half of the scrimmage plays', () => {
    const passes = playTypes.filter((type) => PASSES.includes(type)).length;
    const runs = playTypes.filter((type) => RUNS.includes(type)).length;
    expect(passes / (passes + runs)).toBeGreaterThanOrEqual(0.5);
  });
});
