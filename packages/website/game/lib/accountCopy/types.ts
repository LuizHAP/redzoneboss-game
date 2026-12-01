import type { OAuthErrorCode } from '@game/lib/oauth/types';

export type KnownAuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'user_banned'
  | 'weak_password'
  | 'email_address_invalid'
  | 'email_exists'
  | 'user_already_exists'
  | 'signup_disabled'
  | 'email_provider_disabled'
  | 'provider_disabled'
  | 'over_request_rate_limit'
  | 'over_email_send_rate_limit'
  | 'captcha_failed'
  | 'same_password'
  | 'session_not_found'
  | 'session_expired'
  | 'validation_failed'
  | 'otp_expired'
  | 'flow_state_expired'
  | 'bad_code_verifier';

export interface AuthErrorCopy {
  local: {
    emailRequired: string;
    passwordRequired: string;
    passwordTooShort: string;
    passwordsDiffer: string;
    captchaIncomplete: string;
  };
  byCode: Record<KnownAuthErrorCode, string>;
  inviteRefused: string;
  providerReturn: Record<OAuthErrorCode, string>;
  general: string;
}

export interface AccountCopy {
  common: {
    emailLabel: string;
    emailPlaceholder: string;
    backHome: string;
    unavailableTitle: string;
    unavailableBody: string;
  };
  login: {
    title: string;
    description: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    forgotLink: string;
    submit: string;
    submitting: string;
    noAccount: string;
    signupLink: string;
    emailConfirmed: string;
  };
  signup: {
    title: string;
    description: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmLabel: string;
    confirmPlaceholder: string;
    submit: string;
    submitting: string;
    success: string;
    haveAccount: string;
    loginLink: string;
  };
  forgotPassword: {
    title: string;
    description: string;
    submit: string;
    submitting: string;
    sent: string;
    backToLogin: string;
  };
  resetPassword: {
    title: string;
    description: string;
    newPasswordLabel: string;
    confirmLabel: string;
    submit: string;
    submitting: string;
    expiredLink: string;
    newLink: string;
    opening: string;
  };
  providers: { google: string; apple: string; discord: string; divider: string };
  errors: AuthErrorCopy;
}
