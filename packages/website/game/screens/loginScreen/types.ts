import type { AuthErrorView } from '@game/lib/authErrors/types';
import type { OAuthProvider } from '@game/lib/oauth/types';

export interface LoginScreenProps {
  /** The sign-in providers switched on in /admin/flags; none by default. */
  providers?: readonly OAuthProvider[];
}

export interface LinkNote {
  emailConfirmed: boolean;
  error: AuthErrorView | null;
}
