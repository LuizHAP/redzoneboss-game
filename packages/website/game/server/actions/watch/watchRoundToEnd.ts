'use server';

import type { WatchedRound } from '@endzone/league/services/watchGame/types';
import { createGameSchema } from '@endzone/shared/schemas';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { revealWatchedRound } from './revealWatchedRound';
import { watchGuard } from './watchGuard';

const watchRoundToEndInput = z.object({ week: createGameSchema.shape.week });

const run = playerAction(
  watchRoundToEndInput,
  async (player, { week }) =>
    revealWatchedRound(await watchGuard(player, week), week, Infinity, 'skipped_to_end'),
  { name: 'watchRoundToEnd', refreshes: false, soloOnly: true }
);

export async function watchRoundToEnd(
  input: z.input<typeof watchRoundToEndInput>
): Promise<ActionResult<WatchedRound>> {
  return run(input);
}
