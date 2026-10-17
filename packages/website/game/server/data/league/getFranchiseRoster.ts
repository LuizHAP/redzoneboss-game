import 'server-only';

import { players } from '@endzone/database/schema/players';
import { eq } from 'drizzle-orm';

import type { FranchisePlayer } from './types';

import { getDatabase } from '@game/server/db/database';

export async function getFranchiseRoster(teamId: string): Promise<FranchisePlayer[]> {
  return getDatabase()
    .select({
      id: players.id,
      firstName: players.firstName,
      lastName: players.lastName,
      position: players.position,
      number: players.number,
      overallRating: players.overallRating,
    })
    .from(players)
    .where(eq(players.teamId, teamId))
    .orderBy(players.position, players.lastName);
}
