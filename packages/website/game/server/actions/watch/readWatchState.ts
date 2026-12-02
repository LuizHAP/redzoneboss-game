'use server';

import type { LiveGameRead } from '@endzone/league/services/backgroundGameSimulation/types';
import { readWatchedGame } from '@endzone/league/services/watchGame/readWatchedGame';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { watchGameGuard } from './watchGameGuard';

import { getDatabase } from '@game/server/db/database';

const readWatchStateInput = z.object({ gameId: z.string().min(1) });

// The broadcast reads a watched game again after a stale snap, as it does a live one.
const run = playerAction(
  readWatchStateInput,
  async (player, { gameId }): Promise<LiveGameRead> => {
    await watchGameGuard(player, gameId);
    return readWatchedGame(getDatabase(), gameId);
  },
  { name: 'readWatchState', refreshes: false, soloOnly: true }
);

export async function readWatchState(
  input: z.input<typeof readWatchStateInput>
): Promise<ActionResult<LiveGameRead>> {
  return run(input);
}
