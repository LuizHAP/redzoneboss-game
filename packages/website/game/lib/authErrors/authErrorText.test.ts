import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

import { authErrorText } from './authErrorText';

import { authErrorCopyPtBr } from '@game/lib/accountCopy/authErrorCopyPtBr';
import type { KnownAuthErrorCode } from '@game/lib/accountCopy/types';

const GENERAL = { code: 'unknown', text: authErrorCopyPtBr.general };

describe('authErrorText', () => {
  it.each(Object.entries(authErrorCopyPtBr.byCode))(
    'maps %s to its Portuguese text',
    (code, text) => {
      const error = new AuthApiError('Some English message from Supabase', 400, code);

      expect(authErrorText(error)).toEqual({ code, text });
    }
  );

  it('says the same for user_already_exists as for email_exists', () => {
    const error = new AuthApiError('User already registered', 422, 'user_already_exists');

    expect(authErrorText(error)).toEqual({
      code: 'user_already_exists',
      text: authErrorCopyPtBr.byCode.email_exists,
    });
  });

  it('recognises the invite refusal from the database', () => {
    const error = new AuthApiError('Database error saving new user', 500, 'unexpected_failure');

    expect(authErrorText(error)).toEqual({
      code: 'invite_refused',
      text: authErrorCopyPtBr.inviteRefused,
    });
  });

  it.each([
    ['another unexpected failure', new AuthApiError('Database is down', 500, 'unexpected_failure')],
    ['an unknown code', new AuthApiError('Something new', 400, 'brand_new_code')],
    ['no code', new AuthApiError('No code here', 400, undefined)],
    ['a network failure', new AuthRetryableFetchError('Failed to fetch', 0)],
    ['a thrown Error', new Error('boom')],
    ['null', null],
  ])('shows the general text for %s', (_, error) => {
    expect(authErrorText(error)).toEqual(GENERAL);
  });

  it("never returns Supabase's message", () => {
    const message = 'Invalid login credentials';
    const codes: (KnownAuthErrorCode | 'brand_new_code')[] = [
      'invalid_credentials',
      'brand_new_code',
    ];

    for (const code of codes) {
      expect(authErrorText(new AuthApiError(message, 400, code)).text).not.toBe(message);
    }
  });
});
