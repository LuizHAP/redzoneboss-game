import type { AuthErrorView, AuthScreen } from '@game/lib/authErrors/types';

export interface AuthErrorAlertProps {
  screen: AuthScreen;
  error: AuthErrorView | null;
}
