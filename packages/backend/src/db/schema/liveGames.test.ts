import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { decidedPlays, games, liveGames } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('live game tables', () => {
  it('keep a game situation and its decided plays, and go with the game', async () => {
    const db = await initTestDatabase();
    const gameId = (await db.select({ id: games.id }).from(games).limit(1))[0]!.id;

    await db.insert(liveGames).values({ gameId, snap: 3, situation: { quarter: 1 } });
    await db.insert(decidedPlays).values({
      gameId,
      ordinal: 0,
      elapsedStart: 0,
      row: { description: 'Kickoff' },
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 895,
    });

    const [saved] = await db.select().from(liveGames).where(eq(liveGames.gameId, gameId));
    expect(saved?.snap).toBe(3);
    expect(saved?.situation).toEqual({ quarter: 1 });

    await db.delete(games).where(eq(games.id, gameId));

    expect(await db.select().from(liveGames)).toEqual([]);
    expect(await db.select().from(decidedPlays)).toEqual([]);
  });
});
