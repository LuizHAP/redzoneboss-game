import 'server-only';

import { users } from '@endzone/database/schema/users';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { eq } from 'drizzle-orm';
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
  const db = getDatabase();
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, authUserId))
    .limit(1);
  if (row === undefined) {
    return null;
  }
  const career = await readActiveCareer(db, row.id);
  return { authUserId, userId: row.id, teamId: career?.teamId ?? null, career };
});
