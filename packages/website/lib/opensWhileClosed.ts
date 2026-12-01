import type { NextRequest } from 'next/server';

import { gamePaths } from '@game/navigation/gamePaths';

import { hasSessionCookie } from '@/lib/hasSessionCookie';

const ACCOUNT_PATHS: readonly string[] = [
  gamePaths.login,
  gamePaths.signup,
  gamePaths.forgotPassword,
  gamePaths.resetPassword,
  gamePaths.authCallback,
  gamePaths.authConfirm,
];

/**
 * What passes the proxy while the game is closed to the public: the account screens, so the invited
 * can sign up and in, and any request with a session, which the server then checks against the
 * invites. Only the cookie's presence is read here: the proxy runs before every game request.
 */
export function opensWhileClosed(request: NextRequest): boolean {
  if (ACCOUNT_PATHS.includes(request.nextUrl.pathname)) return true;
  return hasSessionCookie(request);
}
