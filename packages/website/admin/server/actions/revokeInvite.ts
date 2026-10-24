'use server';

import { gameInvites } from '@endzone/database/schema/gameInvites';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { getDatabase } from '@game/server/db/database';

const revokeInviteInput = z.object({ email: z.string().trim().toLowerCase() });

const run = adminAction(revokeInviteInput, async (_admin, { email }) => {
  const [invite] = await getDatabase()
    .update(gameInvites)
    .set({ revokedAt: sql`coalesce(${gameInvites.revokedAt}, now())` })
    .where(eq(gameInvites.email, email))
    .returning({ revokedAt: gameInvites.revokedAt });
  if (invite?.revokedAt == null) {
    throw new AdminRefusal('not_allowed', 'Este email não tem convite.');
  }
  return { revokedAt: invite.revokedAt.toISOString() };
});

export async function revokeInvite(
  input: z.input<typeof revokeInviteInput>
): Promise<AdminActionResult<{ revokedAt: string }>> {
  return run(input);
}
