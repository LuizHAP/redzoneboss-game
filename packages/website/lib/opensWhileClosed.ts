import type { NextRequest } from 'next/server';

import { gamePaths } from '@game/navigation/gamePaths';

const ACCOUNT_PATHS: readonly string[] = [
  gamePaths.login,
  gamePaths.signup,
  gamePaths.forgotPassword,
  gamePaths.resetPassword,
];
// @supabase/ssr's session cookie, split into numbered chunks when it is long
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

/**
 * What passes the proxy while the game is closed to the public: the account screens, so the invited
 * can sign up and in, and any request with a session, which the server then checks against the
 * invites. Only the cookie's presence is read here: the proxy runs before every game request.
 */
export function opensWhileClosed(request: NextRequest): boolean {
  if (ACCOUNT_PATHS.includes(request.nextUrl.pathname)) return true;
  return request.cookies.getAll().some(({ name }) => SESSION_COOKIE.test(name));
}
