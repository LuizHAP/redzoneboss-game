import { games, plays } from '@endzone/database/schema/games';
import { describe, expect, it } from 'vitest';

import { getPlays } from './getPlays';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe("a game's plays", () => {
  it('are in the order they were played, not by the clock text', async () => {
    const db = await openServerTestDatabase();
    const [game] = await db.select().from(games).limit(1);
    const play = (id: string, time: string) => ({
      id,
      gameId: game!.id,
      quarter: 1,
      time,
      down: 1,
      distance: 10,
      yardLine: 25,
      playType: 'pass' as const,
      result: 'complete',
      description: `Pass at ${time}`,
      teamId: game!.homeTeamId,
    });
    for (const [id, time] of [
      ['first', '14:37'],
      ['second', '9:59'],
      ['third', '2:05'],
    ] as const) {
      await db.insert(plays).values(play(id, time));
    }

    expect((await getPlays(game!.seasonId, game!.id)).map((read) => read.id)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });
});
