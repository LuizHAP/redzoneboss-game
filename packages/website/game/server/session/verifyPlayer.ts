import 'server-only';

import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import { gameInvites } from '@endzone/database/schema/gameInvites';
import { seasons } from '@endzone/database/schema/seasons';
import { users } from '@endzone/database/schema/users';
import { isMarkHeld } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import type { FastForwardMark } from '@endzone/league/services/fastForward/types';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { cache } from 'react';

import { readSessionUserId } from './readSessionUserId';
import type { VerifiedPlayer } from './types';

import { readRequestAccountOrigin } from '@game/server/accountOrigin/readRequestAccountOrigin';
import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { countNewAccount } from '@game/server/analytics/countNewAccount';
import { getDatabase } from '@game/server/db/database';

import { accountOriginProperties } from '@/lib/analytics/accountOriginProperties';

export const verifyPlayer = cache(async (): Promise<VerifiedPlayer | null> => {
  const authUserId = await readSessionUserId();
  if (authUserId === null) {
    return null;
  }
  // The user, their invite, their admin row and their active career's latest season in one round
  // trip.
  const db = getDatabase();
  const [row] = await db
    .select({
      id: users.id,
      username: users.username,
      usernameChosen: users.usernameChosen,
      signupCountedAt: users.signupCountedAt,
      careerId: careers.id,
      teamId: careers.teamId,
      fastForward: careers.fastForward,
      dismissed: sql<boolean>`exists (select 1 from career_dismissals d where d.career_id = ${careers.id} and d.resolved_at is null)`,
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
      ? {
          id: row.careerId,
          teamId: row.teamId,
          seasonId: row.seasonId,
          ...(isMarkHeld(row.fastForward as FastForwardMark | null, new Date())
            ? { fastForwarding: true }
            : {}),
          ...(row.dismissed ? { dismissed: true } : {}),
        }
      : null;
  const player: VerifiedPlayer = {
    authUserId,
    userId: row.id,
    teamId: career?.teamId ?? null,
    career,
    invited: row.invite !== null,
    admin: row.admin !== null,
    usernameChosen: row.usernameChosen,
    username: row.username,
  };
  // Every way into the game, email or a provider, passes here once the account exists.
  if (row.signupCountedAt === null) {
    const origin = await readRequestAccountOrigin();
    const method = await countNewAccount(db, authUserId, origin);
    if (method !== null) {
      captureServerEvent(player, 'account_created', {
        method,
        ...accountOriginProperties(origin),
      });
    }
  }
  return player;
});
