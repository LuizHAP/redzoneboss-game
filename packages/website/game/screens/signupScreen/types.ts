import type { OAuthProvider } from '@game/lib/oauth/types';

export interface SignupScreenProps {
  /** The sign-in providers switched on in /admin/flags; none by default. */
  providers?: readonly OAuthProvider[];
}
