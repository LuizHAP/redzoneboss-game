import type { OAuthProvider } from './types';

/** In the order the buttons show them. */
export const OAUTH_PROVIDERS: readonly OAuthProvider[] = ['google', 'apple', 'discord'];

export function isOAuthProvider(value: unknown): value is OAuthProvider {
  return OAUTH_PROVIDERS.includes(value as OAuthProvider);
}

/** The feature flag that shows the provider's button, switched in /admin/flags. */
export function oauthFlagKey(provider: OAuthProvider): string {
  return `auth_${provider}`;
}

/** The provider a flag shows the button of, or null for any other flag. */
export function providerOfFlag(key: string): OAuthProvider | null {
  return OAUTH_PROVIDERS.find((provider) => oauthFlagKey(provider) === key) ?? null;
}
