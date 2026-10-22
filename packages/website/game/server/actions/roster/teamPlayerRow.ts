import 'server-only';

import { rosterOf } from '@endzone/league/repositories/roster/rosterOf';
import { eq } from 'drizzle-orm';

import { ActionRefusal } from '../actionRefusal';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

// The roster's changes and reads act only on the signed-in player's own team, in their career.
export async function teamPlayerRow(player: VerifiedPlayer, playerId: string) {
  if (player.career === null) {
    throw new ActionRefusal('not_allowed', 'That player is not on your team');
  }
  const db = getDatabase();
  const roster = rosterOf(db, { careerId: player.career.id });
  const [row] = await db.select().from(roster).where(eq(roster.id, playerId)).limit(1);
  if (row === undefined || row.teamId !== player.career.teamId) {
    throw new ActionRefusal('not_allowed', 'That player is not on your team');
  }
  return row;
}
