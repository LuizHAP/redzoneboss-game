import 'server-only';

import { careers } from '@endzone/database/schema/careers';
import { gameInvites } from '@endzone/database/schema/gameInvites';
import { seasons } from '@endzone/database/schema/seasons';
import { users } from '@endzone/database/schema/users';
import { and, desc, eq, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { cache } from 'react';

import type { VerifiedPlayer } from './types';

import { E2E_SESSION_COOKIE, E2E_USER_ID } from '@game/lib/e2eIdentity';
import { getDatabase } from '@game/server/db/database';

import { createClient } from '@/lib/supabase/server';

function e2eStandInAllowed(): boolean {
  return process.env.NEXT_PUBLIC_E2E_AUTH === '1' && process.env.NODE_ENV !== 'production';
}

async function readSessionUserId(): Promise<string | null> {
  if (e2eStandInAllowed()) {
    const cookieStore = await cookies();
    return cookieStore.get(E2E_SESSION_COOKIE)?.value === '1' ? E2E_USER_ID : null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const subject = data?.claims.sub;
  return error === null && typeof subject === 'string' ? subject : null;
}

export const verifyPlayer = cache(async (): Promise<VerifiedPlayer | null> => {
  const authUserId = await readSessionUserId();
  if (authUserId === null) {
    return null;
  }
  // The user, their invite and their active career's latest season in one round trip.
  const [row] = await getDatabase()
    .select({
      id: users.id,
      careerId: careers.id,
      teamId: careers.teamId,
      seasonId: seasons.id,
      invite: gameInvites.email,
    })
    .from(users)
    .leftJoin(gameInvites, eq(gameInvites.email, sql`lower(${users.email})`))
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
  };
});
