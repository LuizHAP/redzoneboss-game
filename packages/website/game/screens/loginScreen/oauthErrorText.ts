import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';
import type { AuthErrorView } from '@game/lib/authErrors/types';

/** What the login screen says when a provider sign-in came back without a session. */
export function oauthErrorText(code: string | null): AuthErrorView | null {
  const texts = getAccountCopy().errors.providerReturn;
  return code !== null && Object.hasOwn(texts, code)
    ? { code, text: texts[code as keyof typeof texts] }
    : null;
}
