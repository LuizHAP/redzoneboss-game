import 'server-only';

import { cookies } from 'next/headers';

import { E2E_SESSION_COOKIE, E2E_USER_ID } from '@game/lib/e2eIdentity';

import { createClient } from '@/lib/supabase/server';

function e2eStandInAllowed(): boolean {
  return process.env.NEXT_PUBLIC_E2E_AUTH === '1' && process.env.NODE_ENV !== 'production';
}

/** The signed-in account's id, from the session cookie's verified claims. */
export async function readSessionUserId(): Promise<string | null> {
  if (e2eStandInAllowed()) {
    const cookieStore = await cookies();
    return cookieStore.get(E2E_SESSION_COOKIE)?.value === '1' ? E2E_USER_ID : null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const subject = data?.claims.sub;
  return error === null && typeof subject === 'string' ? subject : null;
}
