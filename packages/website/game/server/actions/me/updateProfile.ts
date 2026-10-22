'use server';

import { users } from '@endzone/database/schema/users';
import { updateUserSchema } from '@endzone/shared/schemas';
import { and, eq, ne } from 'drizzle-orm';
import type { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { profileUserColumns, toProfileUser } from '@game/server/data/me/profileColumns';
import type { ProfileUser } from '@game/server/data/me/types';
import { getDatabase } from '@game/server/db/database';

// The users table caps a username at 20 characters (constraint username_length).
const updateProfileInput = updateUserSchema
  .pick({ username: true, email: true, displayName: true })
  .extend({
    username: updateUserSchema.shape.username
      .unwrap()
      .max(20, 'Username must be 20 characters or less')
      .optional(),
  });

const run = playerAction(
  updateProfileInput,
  async (player, input) => {
    const db = getDatabase();
    if (input.username !== undefined) {
      const [taken] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.username, input.username), ne(users.id, player.userId)))
        .limit(1);
      if (taken !== undefined) {
        throw new ActionRefusal('invalid_input', `Username '${input.username}' is already taken`);
      }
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
