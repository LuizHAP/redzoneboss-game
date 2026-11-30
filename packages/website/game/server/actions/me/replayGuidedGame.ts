'use server';

import { users } from '@endzone/database/schema/users';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

// Only a finished trail becomes a replay: one still due keeps counting as a first view.
const run = playerAction(
  z.undefined(),
  async (player) => {
    await getDatabase()
      .update(users)
      .set({ guidedGame: 'replay' })
      .where(and(eq(users.id, player.userId), eq(users.guidedGame, 'done')));
    return null;
  },
  { name: 'replayGuidedGame', refreshes: false }
);

export async function replayGuidedGame(): Promise<ActionResult<null>> {
  return run(undefined);
}
