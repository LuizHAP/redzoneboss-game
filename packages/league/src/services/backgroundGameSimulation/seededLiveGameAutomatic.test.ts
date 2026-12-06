import { games, plays } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { PlayExecutionService } from './playExecutionService';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';

const LONG = 240_000;
const PLAYED = './__snapshots__/seededLiveGame.automatic.week.json';
// A week-1 game of the migration's season: its id, and so every snap's seed, is the same each run.
const GAME = '99a970b3-d857-4694-ae94-eba6b3ea0ec8';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

function facadeOn(database: Database) {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(database)),
    database
  );
}

// Every play of the game in order, and how each of the week's other games ended.
async function weekPlayed() {
  const own = await db
    .select()
    .from(plays)
    .where(eq(plays.gameId, GAME))
    .orderBy(asc(plays.sequence));
  const [game] = await db.select().from(games).where(eq(games.id, GAME));
  const others = await db
    .select({ id: games.id, home: games.homeScore, away: games.awayScore, status: games.status })
    .from(games)
    .where(and(eq(games.seasonId, game!.seasonId), eq(games.week, 1), ne(games.id, GAME)))
    .orderBy(asc(games.id));
  return {
    final: `${game!.homeScore}-${game!.awayScore} ${game!.status}`,
    plays: own.map(
      (play) =>
        `Q${play.quarter} ${play.time} ${play.down}&${play.distance}@${play.yardLine} ${play.playType} ${play.yardsGained} ${play.description}`
    ),
    others: others.map(
      (other) => `${other.id.slice(0, 8)} ${other.home}-${other.away} ${other.status}`
    ),
  };
}

describe('a seeded live game with the automatic levels', () => {
  it(
    'plays the same, snap by snap, on every run',
    async () => {
      const facade = facadeOn(db);
      await facade.executeLiveOpeningKickoff(GAME, 'home');
      for (let snap = 0; snap < 400; snap++) {
        const { gameState } = await facade.executeLivePlay(GAME, 'auto');
        if (gameState.isCompleted) break;
      }

      await expect(JSON.stringify(await weekPlayed(), null, 2)).toMatchFileSnapshot(PLAYED);
    },
    LONG
  );

  it(
    'plays the same game when Sim to End plays it out from the kickoff',
    async () => {
      const facade = facadeOn(db);
      await facade.executeLiveOpeningKickoff(GAME, 'home');
      await facade.finishLiveGame(GAME);

      await expect(JSON.stringify(await weekPlayed(), null, 2)).toMatchFileSnapshot(PLAYED);
    },
    LONG
  );
});
