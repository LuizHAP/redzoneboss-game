import { games, teamGameStats } from '@endzone/database/schema/schema';
import { asc } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { beforeAll, describe, expect, it } from 'vitest';

import { getGameDetails } from './gamesController';

import { initTestDatabase } from '@/tests/testDatabase';

let game: typeof games.$inferSelect;

beforeAll(async () => {
  const db = await initTestDatabase();
  game = (await db.select().from(games).orderBy(asc(games.id)).limit(1))[0]!;
  await db.insert(teamGameStats).values([
    { id: 'box-home', gameId: game.id, teamId: game.homeTeamId, totalYards: 300 },
    { id: 'box-away', gameId: game.id, teamId: game.awayTeamId, totalYards: 200 },
  ]);
});

async function details() {
  let body: { data: { boxScore?: unknown } } | undefined;
  const res = {
    json: (value: typeof body) => (body = value),
    status: () => res,
  } as unknown as Response;
  await getGameDetails({ params: { gameId: game.id } } as unknown as Request, res);
  return body!.data;
}

// The page of a finished game shows its summary, which read 0 everywhere without the stored box
// score.
describe("a game's details", () => {
  it('carry the box score the game stored when it ended', async () => {
    expect(await details()).toMatchObject({
      boxScore: { home: { totalYards: 300 }, away: { totalYards: 200 } },
    });
  });
});
