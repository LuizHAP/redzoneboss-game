import type { AuthScreen } from '@game/lib/authErrors/types';
import type { OAuthProvider } from '@game/lib/oauth/types';

export interface OAuthButtonsProps {
  /** The game page to come back to after the provider's page. */
  returnUrl: string | null;
  /** The providers switched on in /admin/flags. */
  providers: readonly OAuthProvider[];
  /** The account screen the buttons sit on, for the error event. */
  screen: AuthScreen;
  disabled?: boolean;
}
