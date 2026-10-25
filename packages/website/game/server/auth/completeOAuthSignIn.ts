import { isOAuthProvider } from '@game/lib/oauth/oauthProviders';
import type { OAuthErrorCode } from '@game/lib/oauth/types';
import { gamePaths, isGameReturnUrl } from '@game/navigation/gamePaths';

// Supabase Auth answers any refusal from the database this way; the only one a sign-in meets is
// the invite check on auth.users.
const DATABASE_REFUSAL = 'Database error saving new user';

type ExchangeCode = (code: string) => Promise<{ error: unknown }>;

function refusal(params: URLSearchParams): OAuthErrorCode | null {
  const error = params.get('error');
  if (error === null) return null;
  if (error === 'access_denied') return 'cancelled';
  if (params.get('error_description') !== DATABASE_REFUSAL) return 'failed';
  return params.get('provider') === 'apple' ? 'no_invite_apple' : 'no_invite';
}

/**
 * Where the provider's return lands: the game's entry, which applies its own rules, once the code
 * became the cookie session; otherwise the login screen saying what went wrong.
 */
export async function completeOAuthSignIn(
  params: URLSearchParams,
  exchangeCode: ExchangeCode
): Promise<string> {
  const returnUrl = params.get('returnUrl');
  const back = isGameReturnUrl(returnUrl) ? { returnUrl } : {};
  const toLogin = (oauthError: OAuthErrorCode) =>
    `${gamePaths.login}?${new URLSearchParams({ oauthError, ...back }).toString()}`;

  const refused = refusal(params);
  if (refused !== null) return toLogin(refused);
  const code = params.get('code');
  if (code === null || !isOAuthProvider(params.get('provider'))) return toLogin('failed');
  const { error } = await exchangeCode(code);
  if (error !== null) return toLogin('failed');
  return isGameReturnUrl(returnUrl)
    ? `${gamePaths.entry}?${new URLSearchParams({ returnUrl }).toString()}`
    : gamePaths.entry;
}
