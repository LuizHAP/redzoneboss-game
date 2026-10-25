import 'server-only';

import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import { gameInvites } from '@endzone/database/schema/gameInvites';
import { seasons } from '@endzone/database/schema/seasons';
import { users } from '@endzone/database/schema/users';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { cache } from 'react';

import { readSessionUserId } from './readSessionUserId';
import type { VerifiedPlayer } from './types';

import { getDatabase } from '@game/server/db/database';

export const verifyPlayer = cache(async (): Promise<VerifiedPlayer | null> => {
  const authUserId = await readSessionUserId();
  if (authUserId === null) {
    return null;
  }
  // The user, their invite, their admin row and their active career's latest season in one round
  // trip.
  const [row] = await getDatabase()
    .select({
      id: users.id,
      usernameChosen: users.usernameChosen,
      careerId: careers.id,
      teamId: careers.teamId,
      seasonId: seasons.id,
      invite: gameInvites.email,
      admin: admins.userId,
    })
    .from(users)
    .leftJoin(
      gameInvites,
      and(eq(gameInvites.email, sql`lower(${users.email})`), isNull(gameInvites.revokedAt))
    )
    .leftJoin(admins, eq(admins.userId, users.id))
    .leftJoin(careers, and(eq(careers.userId, users.id), eq(careers.status, 'active')))
    .leftJoin(seasons, eq(seasons.careerId, careers.id))
    .where(eq(users.id, authUserId))
    .orderBy(desc(seasons.year))
    .limit(1);
  if (row === undefined) {
    return null;
  }
  const career =
    row.careerId !== null && row.teamId !== null && row.seasonId !== null
      ? { id: row.careerId, teamId: row.teamId, seasonId: row.seasonId }
      : null;
  return {
    authUserId,
    userId: row.id,
    teamId: career?.teamId ?? null,
    career,
    invited: row.invite !== null,
    admin: row.admin !== null,
    usernameChosen: row.usernameChosen,
  };
});
