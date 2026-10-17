'use server';

import { users } from '@endzone/database/schema/users';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const run = playerAction(z.undefined(), async (player) => {
  await getDatabase()
    .update(users)
    .set({ favoriteTeamId: null, updatedAt: new Date().toISOString() })
    .where(eq(users.id, player.userId));
  return null;
});

export async function leaveTeam(): Promise<ActionResult<null>> {
  return run(undefined);
}
