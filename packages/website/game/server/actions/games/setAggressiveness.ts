'use server';

import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { currentWeekGame } from './currentWeekGame';
import { liveChange } from './liveChange';

import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const setAggressivenessInput = z.object({
  gameId: z.string().min(1),
  choice: z.enum(['auto', 'conservative', 'balanced', 'aggressive']),
  snap: z.number().int().min(0).optional(),
});

type Changed = Awaited<ReturnType<ReturnType<typeof liveGameFacade>['setCoachLevel']>>;

const run = playerAction(
  setAggressivenessInput,
  async (player, { gameId, choice, snap }) => {
    const game = await currentWeekGame(player, gameId);
    const side = game.homeTeamId === player.teamId ? 'home' : 'away';
    return liveChange(() => liveGameFacade().setCoachLevel(gameId, side, choice, snap));
  },
  { name: 'setAggressiveness', refreshes: false }
);

export async function setAggressiveness(
  input: z.input<typeof setAggressivenessInput>
): Promise<ActionResult<Changed>> {
  return run(input);
}
