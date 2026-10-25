import { describe, expect, it } from 'vitest';

import { isOAuthProvider, oauthFlagKey, providerOfFlag } from './oauthProviders';

describe('the sign-in providers', () => {
  it('tells a provider from any other value', () => {
    expect(isOAuthProvider('apple')).toBe(true);
    expect(isOAuthProvider('github')).toBe(false);
    expect(isOAuthProvider(null)).toBe(false);
  });

  it('names the flag that shows each button', () => {
    expect(oauthFlagKey('google')).toBe('auth_google');
    expect(oauthFlagKey('discord')).toBe('auth_discord');
  });

  it('tells which provider a flag belongs to', () => {
    expect(providerOfFlag('auth_apple')).toBe('apple');
    expect(providerOfFlag('game')).toBeNull();
  });
});
