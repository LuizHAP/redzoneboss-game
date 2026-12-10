import 'server-only';

import { admins } from '@endzone/database/schema/admins';
import { gameInvites } from '@endzone/database/schema/gameInvites';
import { seasons } from '@endzone/database/schema/seasons';
import { users } from '@endzone/database/schema/users';
import { isMarkHeld } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import type { FastForwardMark } from '@endzone/league/services/fastForward/types';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { cache } from 'react';

import {
  activeWorldColumns,
  effectiveCareerId,
  leagueOn,
  playingSeat,
  seatOn,
  soloCareerOn,
  soloCareer,
  worldCareer,
  worldCareerOn,
  worldLeague,
} from './activeWorldSql';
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
  // The user, their invite, their admin row and the latest season of their active world (the league's
  // when they play it, else their own career) in one round trip.
  const db = getDatabase();
  const [row] = await db
    .select({
      id: users.id,
      username: users.username,
      usernameChosen: users.usernameChosen,
      signupCountedAt: users.signupCountedAt,
      ...activeWorldColumns,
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
    .leftJoin(playingSeat, seatOn)
    .leftJoin(worldLeague, leagueOn)
    .leftJoin(worldCareer, worldCareerOn)
    .leftJoin(soloCareer, soloCareerOn)
    .leftJoin(seasons, eq(seasons.careerId, effectiveCareerId))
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
          ...(row.leagueId !== null && row.leagueGroupId !== null
            ? {
                league: {
                  id: row.leagueId,
                  groupId: row.leagueGroupId,
                  deadlineAt: row.leagueDeadlineAt,
                },
              }
            : {}),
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
    signupCountedAt: row.signupCountedAt === null ? new Date() : new Date(row.signupCountedAt),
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
