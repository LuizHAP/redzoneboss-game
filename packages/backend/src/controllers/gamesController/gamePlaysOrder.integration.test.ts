import { games, plays } from '@endzone/database/schema/schema';
import type { Request, Response } from 'express';
import { beforeAll, describe, expect, it } from 'vitest';

import { getGamePlays } from './gamesController';

import { getGamePlays as getStandingsGamePlays } from '@/controllers/standingsController/standingsController';
import { initTestDatabase } from '@/tests/testDatabase';

let gameId: string;

beforeAll(async () => {
  const db = await initTestDatabase();
  const game = (await db.select().from(games).limit(1))[0]!;
  gameId = game.id;
  const play = (id: string, quarter: number, time: string) => ({
    id,
    gameId,
    quarter,
    time,
    down: 1,
    distance: 10,
    yardLine: 25,
    playType: 'run' as const,
    result: 'rush',
    yardsGained: 3,
    description: id,
    teamId: game.homeTeamId,
    isScoring: false,
  });
  await db
    .insert(plays)
    .values([
      play('first', 1, '14:37'),
      play('second', 1, '9:59'),
      play('third', 1, '2:00'),
      play('fourth', 2, '15:00'),
    ]);
});

type Handler = (req: Request, res: Response) => Promise<void>;

// The games endpoint sends { plays }, the standings one the plays themselves
async function descriptions(handler: Handler, read: (data: never) => { description: string }[]) {
  let body: { data: never } | undefined;
  const res = {
    json: (value: typeof body) => (body = value),
    status: () => res,
  } as unknown as Response;
  await handler({ params: { gameId } } as unknown as Request, res);
  return read(body!.data).map((play) => play.description);
}

// Both endpoints sorted a quarter's plays by the clock as text, so "2:00" came before "9:59" and
// "14:37", and a finished game's play-by-play read out of order.
describe("a game's plays after the fact", () => {
  it('come back in the order they were played', async () => {
    const inOrder = ['first', 'second', 'third', 'fourth'];
    expect(
      await descriptions(getGamePlays, (data: { plays: { description: string }[] }) => data.plays)
    ).toEqual(inOrder);
    expect(
      await descriptions(getStandingsGamePlays, (data: { description: string }[]) => data)
    ).toEqual(['first', 'second', 'third', 'fourth']);
  });
});
