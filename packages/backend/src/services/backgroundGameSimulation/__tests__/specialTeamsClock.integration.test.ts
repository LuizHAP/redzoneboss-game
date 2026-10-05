import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { getSqlite } from '@/db/connection';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

interface PlayRow {
  quarter: number;
  time: string;
  play_type: string;
  result: string;
}

const seconds = (time: string) => {
  const [minutes, secs] = time.split(':').map(Number);
  return minutes! * 60 + secs!;
};

describe('the clock on special teams in background games', () => {
  // Seconds each play took off the clock, keyed by "play_type/result".
  const clockUsed = new Map<string, number[]>();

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
        .prepare(
          'SELECT quarter, time, play_type, result FROM plays WHERE game_id = ? ORDER BY rowid'
        )
        .all(game.id) as PlayRow[];
      rows.slice(0, -1).forEach((play, i) => {
        const next = rows[i + 1]!;
        if (play.quarter !== next.quarter) return;
        // The two-minute warning stops the clock in the middle of the play.
        if ((play.quarter === 2 || play.quarter === 4) && next.time === '2:00') return;
        // A kickoff after a score is stored with the clock of the scoring play's snap, 15:00
        // too after a touchdown on the first snap of a half; only the kickoffs that open a half
        // carry their own clock.
        const opensHalf =
          (i === 0 || rows[i - 1]!.quarter !== play.quarter) &&
          (play.quarter === 1 || play.quarter === 3);
        if (play.play_type === 'kickoff' && !opensHalf) return;
        const key = `${play.play_type}/${play.result}`;
        clockUsed.set(key, [
          ...(clockUsed.get(key) ?? []),
          seconds(play.time) - seconds(next.time),
        ]);
      });
    }
  });

  // The clock only starts when the returner touches the ball.
  it('takes no time off the clock on a touchback', () => {
    const touchbacks = clockUsed.get('kickoff/touchback') ?? [];
    expect(touchbacks.length).toBeGreaterThan(0);
    expect(touchbacks.filter((used) => used !== 0)).toEqual([]);
  });

  it('takes the length of the return on a returned kickoff', () => {
    const returns = clockUsed.get('kickoff/kickoff') ?? [];
    expect(returns.length).toBeGreaterThan(0);
    expect(returns.filter((used) => used < 5 || used > 8)).toEqual([]);
  });

  // A try is an untimed down.
  it('takes no time off the clock on an extra point', () => {
    const tries = [
      ...(clockUsed.get('extra_point/extra_point_good') ?? []),
      ...(clockUsed.get('extra_point/extra_point_missed') ?? []),
    ];
    expect(tries.length).toBeGreaterThan(0);
    expect(tries.filter((used) => used !== 0)).toEqual([]);
  });

  // The clock stops on the change of possession.
  it('takes only the kick and return on a punt', () => {
    const punts = clockUsed.get('punt/punt') ?? [];
    expect(punts.length).toBeGreaterThan(0);
    expect(punts.filter((used) => used < 8 || used > 12)).toEqual([]);
  });
});
