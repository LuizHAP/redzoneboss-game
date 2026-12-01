export type AuthScreen = 'login' | 'signup' | 'forgot_password' | 'reset_password';

export interface AuthErrorView {
  /** A Supabase code, a provider return code, 'invite_refused', 'local_validation' or 'unknown'. */
  code: string;
  text: string;
}
