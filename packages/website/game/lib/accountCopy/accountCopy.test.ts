import { describe, expect, it } from 'vitest';

import { getAccountCopy } from './getAccountCopy';

const FR_013_CODES = [
  'invalid_credentials',
  'email_not_confirmed',
  'user_banned',
  'weak_password',
  'email_address_invalid',
  'signup_disabled',
  'email_provider_disabled',
  'provider_disabled',
  'over_request_rate_limit',
  'over_email_send_rate_limit',
  'captcha_failed',
  'same_password',
  'session_not_found',
  'session_expired',
  'validation_failed',
];

const SUPABASE_MESSAGES = [
  'Invalid login credentials',
  'Email not confirmed',
  'Email rate limit exceeded',
  'Password should be at least 6 characters.',
  'Database error saving new user',
];

function flatten(value: unknown): unknown[] {
  return typeof value === 'object' && value !== null
    ? Object.values(value).flatMap(flatten)
    : [value];
}

describe('the account dictionary', () => {
  it('has a text for every Supabase code the screens handle', () => {
    const { byCode } = getAccountCopy().errors;

    for (const code of FR_013_CODES) {
      expect(byCode[code as keyof typeof byCode], code).toMatch(/\S/);
    }
  });

  it('holds only non-empty strings', () => {
    for (const value of flatten(getAccountCopy())) {
      expect(typeof value).toBe('string');
      expect(value).toMatch(/\S/);
    }
  });

  it("never repeats one of Supabase's English messages", () => {
    const values = flatten(getAccountCopy());

    for (const message of SUPABASE_MESSAGES) {
      expect(values).not.toContain(message);
    }
  });
});
