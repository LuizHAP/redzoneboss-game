import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, plays, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

interface PlayRow {
  quarter: number;
  time: string;
  play_type: string;
}

const seconds = (time: string) => {
  const [minutes, secs] = time.split(':').map(Number);
  return minutes! * 60 + secs!;
};

// The clock special teams use is checked in specialTeamsClock; here only snaps in a row count.
const isSnap = (row: PlayRow) => row.play_type !== 'kickoff' && row.play_type !== 'extra_point';

describe('the two-minute warning in background games', () => {
  const runPastTheWarning: string[] = [];
  let snapsBeforeTheWarning = 0;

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
      const rows: PlayRow[] = await db
        .select({ quarter: plays.quarter, time: plays.time, play_type: plays.playType })
        .from(plays)
        .where(eq(plays.gameId, game.id))
        .orderBy(plays.sequence);
      rows.slice(0, -1).forEach((row, i) => {
        const next = rows[i + 1]!;
        if (!isSnap(row) || !isSnap(next) || next.quarter !== row.quarter) return;
        if ((row.quarter !== 2 && row.quarter !== 4) || seconds(row.time) <= 120) return;
        snapsBeforeTheWarning++;
        if (seconds(next.time) < 120)
          runPastTheWarning.push(`Q${row.quarter} ${row.time} -> ${next.time}`);
      });
    }
  });

  // The clock ran straight through 2:00 at the end of each half.
  it('stops the clock at 2:00 in the 2nd and 4th quarters', () => {
    expect(snapsBeforeTheWarning).toBeGreaterThan(0);
    expect(runPastTheWarning).toEqual([]);
  });
});
