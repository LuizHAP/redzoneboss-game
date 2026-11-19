'use server';

import { simulateGameQuick } from '@endzone/league/services/instantGame/simulateInstantGame';
import { gameSchema } from '@endzone/shared/schemas';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { careerGame } from './careerGame';
import { draftClosedGuard } from './draftClosedGuard';

import { getDatabase } from '@game/server/db/database';

const simulateGameInput = z.object({ gameId: gameSchema.shape.id });

const run = playerAction(
  simulateGameInput,
  async (player, { gameId }) => {
    const game = await careerGame(player, gameId);
    await draftClosedGuard(game.seasonId);
    const result = await simulateGameQuick(getDatabase(), gameId);
    return { homeScore: result.finalScore.home, awayScore: result.finalScore.away };
  },
  { name: 'simulateGame', refreshes: false }
);

export async function simulateGame(
  input: z.input<typeof simulateGameInput>
): Promise<ActionResult<{ homeScore: number; awayScore: number }>> {
  return run(input);
}
