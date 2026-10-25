'use server';

import { users } from '@endzone/database/schema/users';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { refuseTakenUsername, usernameField } from './usernameRules';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const chooseUsernameInput = z.object({ username: usernameField });

const run = playerAction(
  chooseUsernameInput,
  async (player, input) => {
    const db = getDatabase();
    await refuseTakenUsername(db, input.username, player.userId);
    await db
      .update(users)
      .set({ username: input.username, usernameChosen: true, updatedAt: new Date().toISOString() })
      .where(eq(users.id, player.userId));
    captureServerEvent(player, 'username_chosen');
    return { username: input.username };
  },
  { name: 'chooseUsername' }
);

export async function chooseUsername(
  input: z.input<typeof chooseUsernameInput>
): Promise<ActionResult<{ username: string }>> {
  return run(input);
}
