import 'server-only';

import { players } from '@endzone/database/schema/players';
import { eq } from 'drizzle-orm';

import { ActionRefusal } from '../actionRefusal';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

// The roster's changes and reads act only on the signed-in player's own team.
export async function teamPlayerRow(player: VerifiedPlayer, playerId: string) {
  const [row] = await getDatabase().select().from(players).where(eq(players.id, playerId)).limit(1);
  if (row === undefined || player.teamId === null || row.teamId !== player.teamId) {
    throw new ActionRefusal('not_allowed', 'That player is not on your team');
  }
  return row;
}
