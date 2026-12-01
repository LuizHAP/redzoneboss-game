import type { AuthErrorView } from './types';

import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';

// Supabase Auth answers any refusal from the database this way; the only one sign-up meets is
// the invite check on auth.users.
const DATABASE_REFUSAL = 'Database error saving new user';

function field(error: unknown, name: 'code' | 'message'): string | null {
  if (typeof error !== 'object' || error === null || !(name in error)) return null;
  const value = (error as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : null;
}

export function authErrorText(error: unknown): AuthErrorView {
  const { byCode, inviteRefused, general } = getAccountCopy().errors;
  const code = field(error, 'code');
  if (code !== null && Object.hasOwn(byCode, code)) {
    return { code, text: byCode[code as keyof typeof byCode] };
  }
  if (code === 'unexpected_failure' && field(error, 'message') === DATABASE_REFUSAL) {
    return { code: 'invite_refused', text: inviteRefused };
  }
  return { code: 'unknown', text: general };
}
