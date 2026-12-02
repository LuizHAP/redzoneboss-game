'use server';

import type { WatchedRound } from '@endzone/league/services/watchGame/types';
import { createGameSchema } from '@endzone/shared/schemas';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { revealWatchedRound } from './revealWatchedRound';
import { watchGuard } from './watchGuard';

const watchTickInput = z.object({
  week: createGameSchema.shape.week,
  until: z.number().int().min(0),
});

// Called every half second while a round is watched: the page refreshes only at the round's end.
const run = playerAction(
  watchTickInput,
  async (player, { week, until }) =>
    revealWatchedRound(await watchGuard(player, week), week, until, 'watched'),
  { name: 'watchTick', refreshes: false, soloOnly: true }
);

export async function watchTick(
  input: z.input<typeof watchTickInput>
): Promise<ActionResult<WatchedRound>> {
  return run(input);
}
