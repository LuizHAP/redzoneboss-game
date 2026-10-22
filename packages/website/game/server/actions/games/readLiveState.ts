'use server';

import type { LiveGameRead } from '@endzone/league/services/backgroundGameSimulation/types';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { teamGame } from './teamGame';

import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const readLiveStateInput = z.object({ gameId: z.string().min(1) });

// A read through an action: the screen asks for it after a stale snap, mid-game (research D6).
const run = playerAction(
  readLiveStateInput,
  async (player, { gameId }): Promise<LiveGameRead> => {
    await teamGame(player, gameId);
    return liveGameFacade().readLiveGame(gameId);
  },
  { name: 'readLiveState', refreshes: false }
);

export async function readLiveState(
  input: z.input<typeof readLiveStateInput>
): Promise<ActionResult<LiveGameRead>> {
  return run(input);
}
