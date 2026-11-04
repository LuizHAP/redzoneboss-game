import { games, seasons } from '@endzone/database/schema/schema';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { recordLiveResolvePlay } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

const MAX_PLAYS = 20;

let weekOne: string[];
let weekTwo: string[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  const weekOf = async (week: number) =>
    (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, week)))
    ).map((game) => game.id);
  weekOne = await weekOf(1);
  weekTwo = await weekOf(2);
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

// Runs plays until the shared engine resolves one, and returns the weather it was played in.
async function weatherOfNextPlay(play: () => Promise<unknown>): Promise<string> {
  const { resolvePlay, restore } = recordLiveResolvePlay(facade);
  try {
    for (let i = 0; i < MAX_PLAYS && resolvePlay.mock.calls.length === 0; i++) await play();
    return resolvePlay.mock.calls[0]![5].weather.type;
  } finally {
    restore();
  }
}

describe('the weather background and live games are played in', () => {
  // Every background and live game was played in a dome, where passes are completed more often
  // than in the open air most instant games are played in.
  it('is drawn for each game the way instant games draw it', async () => {
    const liveGame = weekOne[0]!;
    const weathers: string[] = [];

    await facade.executeLivePlay(liveGame, 'auto');
    weathers.push(await weatherOfNextPlay(() => facade.executeLivePlay(liveGame, 'auto')));
    for (const gameId of weekTwo) {
      const game = await weekGameOf(facade, gameId);
      await game.play();
      weathers.push(await weatherOfNextPlay(game.play));
    }

    expect(weathers).toContain('clear');
  });
});
