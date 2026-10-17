import { games, plays, seasons } from '@endzone/database/schema/schema';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { saveLiveGameResult } from './scheduleController';

import { backgroundGameSimulation } from '@/services/backgroundGameSimulation/backgroundGameSimulation';
import { initTestDatabase } from '@/tests/testDatabase';

describe('saveLiveGameResult', () => {
  // The backend already records every live play as it happens. Adding the frontend's copy
  // of the same plays doubled the game's stats when finalizeGame aggregated them.
  it('keeps the plays recorded live instead of adding the frontend copy', async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const game = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
        .limit(1)
    )[0]!;
    for (let i = 0; i < 5; i++) {
      await backgroundGameSimulation.executeLivePlay(game.id, i % 2 ? 'run' : 'pass');
    }
    const recordedLive = (await db.select().from(plays).where(eq(plays.gameId, game.id))).length;
    const frontendCopy = Array.from({ length: 5 }, (_, i) => ({
      eventType: 'play',
      quarter: 1,
      time: '14:00',
      description: `play ${i}`,
      details: {
        playType: 'pass',
        result: 'complete',
        yardsGained: 10,
        offenseTeamId: game.homeTeamId,
      },
    }));

    await saveLiveGameResult(
      {
        params: { gameId: game.id },
        body: { homeScore: 21, awayScore: 14, plays: frontendCopy },
      } as unknown as Parameters<typeof saveLiveGameResult>[0],
      { json: () => undefined } as unknown as Parameters<typeof saveLiveGameResult>[1]
    );

    expect(recordedLive).toBeGreaterThan(0);
    expect(await db.select().from(plays).where(eq(plays.gameId, game.id))).toHaveLength(
      recordedLive
    );
    const saved = (await db.select().from(games).where(eq(games.id, game.id)))[0]!;
    expect(saved).toMatchObject({ status: 'completed', homeScore: 21, awayScore: 14 });
  });
});
