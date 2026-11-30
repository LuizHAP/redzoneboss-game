'use server';

import { users } from '@endzone/database/schema/users';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.undefined(),
  async (player) => {
    await getDatabase()
      .update(users)
      .set({ guidedGame: 'done' })
      .where(eq(users.id, player.userId));
    return null;
  },
  { name: 'finishGuidedGame', refreshes: false }
);

export async function finishGuidedGame(): Promise<ActionResult<null>> {
  return run(undefined);
}
