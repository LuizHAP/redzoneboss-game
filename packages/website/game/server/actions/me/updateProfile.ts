'use server';

import { users } from '@endzone/database/schema/users';
import { updateUserSchema } from '@endzone/shared/schemas';
import { eq } from 'drizzle-orm';
import type { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { refuseTakenUsername, usernameField } from './usernameRules';

import { profileUserColumns, toProfileUser } from '@game/server/data/me/profileColumns';
import type { ProfileUser } from '@game/server/data/me/types';
import { getDatabase } from '@game/server/db/database';

const updateProfileInput = updateUserSchema
  .pick({ username: true, email: true, displayName: true })
  .extend({ username: usernameField.optional() });

const run = playerAction(
  updateProfileInput,
  async (player, input) => {
    const db = getDatabase();
    if (input.username !== undefined) {
      await refuseTakenUsername(db, input.username, player.userId);
    }
    const [updated] = await db
      .update(users)
      .set({
        ...(input.username !== undefined ? { username: input.username } : {}),
        ...(typeof input.email === 'string' ? { email: input.email } : {}),
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(users.id, player.userId))
      .returning(profileUserColumns);
    if (updated === undefined) {
      throw new Error(`No users row for player ${player.userId}`);
    }
    return toProfileUser(updated);
  },
  { name: 'updateProfile' }
);

export async function updateProfile(
  input: z.input<typeof updateProfileInput>
): Promise<ActionResult<ProfileUser>> {
  return run(input);
}
