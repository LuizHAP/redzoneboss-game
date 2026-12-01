import { gamePaths, isGameReturnUrl } from '@game/navigation/gamePaths';
import { captureServerEvent } from '@game/server/analytics/captureServerEvent';

type ExchangeCode = (
  code: string
) => Promise<{ data?: { user?: { id: string } | null } | null; error: unknown }>;

const LINK_ERROR = /^[a-z_]{1,64}$/;

function toLogin(params: Record<string, string>): string {
  return `${gamePaths.login}?${new URLSearchParams(params).toString()}`;
}

/**
 * Where the confirmation link lands. Supabase confirmed the email before it sent the code, so a
 * code that cannot become a session here (another browser holds the PKCE verifier) still means
 * the email is confirmed.
 */
export async function completeEmailConfirmation(
  params: URLSearchParams,
  exchangeCode: ExchangeCode
): Promise<string> {
  const code = params.get('code');
  if (code !== null) {
    const { data, error } = await exchangeCode(code).catch((thrown: unknown) => ({
      data: null,
      error: thrown,
    }));
    if (error !== null && error !== undefined) return toLogin({ emailConfirmed: '1' });
    if (data?.user) {
      captureServerEvent({ authUserId: data.user.id }, 'game_login', { method: 'email' });
    }
    const asked = params.get('returnUrl');
    return isGameReturnUrl(asked) ? asked : gamePaths.entry;
  }
  const errorCode = params.get('error_code');
  if (errorCode !== null) {
    return toLogin({ linkError: LINK_ERROR.test(errorCode) ? errorCode : 'unknown' });
  }
  if (params.get('error') !== null) return toLogin({ linkError: 'unknown' });
  return gamePaths.login;
}
