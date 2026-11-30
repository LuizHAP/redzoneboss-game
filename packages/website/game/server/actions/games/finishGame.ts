'use server';

import { games } from '@endzone/database/schema/games';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { loadGameBoxScore } from '@endzone/league/services/gameBoxScore/loadGameBoxScore';
import type { GameBoxScore } from '@endzone/league/services/gameBoxScore/types';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { currentWeekGame } from './currentWeekGame';
import { liveChange } from './liveChange';
import { sendGameFinished } from './sendGameFinished';
import { sendPlayerInjuries } from './sendPlayerInjuries';

import { getDatabase } from '@game/server/db/database';
import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const finishGameInput = z.object({ gameId: z.string().min(1) });

type FinishedLiveGame = Awaited<ReturnType<BackgroundGameSimulationFacade['finishLiveGame']>> & {
  boxScore: GameBoxScore | null;
};

const run = playerAction(
  finishGameInput,
  async (player, { gameId }): Promise<FinishedLiveGame> => {
    const weekGame = await currentWeekGame(player, gameId);
    const finished = await liveChange(() => liveGameFacade().finishLiveGame(gameId));
    if (finished.finishedNow) {
      sendPlayerInjuries(player, finished.injuries);
      sendGameFinished(player, weekGame, finished.gameState, 'simulated_rest');
    }
    const db = getDatabase();
    const [game] = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
    return { ...finished, boxScore: game === undefined ? null : await loadGameBoxScore(db, game) };
  },
  { name: 'finishGame', refreshes: false }
);

export async function finishGame(
  input: z.input<typeof finishGameInput>
): Promise<ActionResult<FinishedLiveGame>> {
  return run(input);
}
