import 'server-only';

import { users } from '@endzone/database/schema/users';
import type { GuidedGameState } from '@endzone/database/schema/users';
import { eq } from 'drizzle-orm';

import { getDatabase } from '@game/server/db/database';

export async function readGuidedGame(userId: string): Promise<GuidedGameState> {
  const [row] = await getDatabase()
    .select({ guidedGame: users.guidedGame })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.guidedGame ?? 'done';
}
