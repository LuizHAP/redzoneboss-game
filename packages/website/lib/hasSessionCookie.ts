import type { NextRequest } from 'next/server';

// @supabase/ssr's session cookie, split into numbered chunks when it is long
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

/** Whether the request carries a Supabase session; the cookie is not verified here. */
export function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(({ name }) => SESSION_COOKIE.test(name));
}
