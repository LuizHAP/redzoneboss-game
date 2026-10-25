import { NO_INVITE_TEXT } from '@game/screens/signupScreen/signUpErrorText';

const TEXTS: Record<string, string> = {
  no_invite: NO_INVITE_TEXT,
  no_invite_apple:
    'Apple shared a private relay address, which has no invite. Sign in again and choose Share My Email, or sign up with the email your invite was sent to.',
  cancelled: 'Sign-in was cancelled. Try again, or sign in with your email and password.',
  failed: "Sign-in didn't finish. Please try again.",
};

/** What the login screen says when a provider sign-in came back without a session. */
export function oauthErrorText(code: string | null): string | null {
  return code !== null && Object.hasOwn(TEXTS, code) ? TEXTS[code]! : null;
}
