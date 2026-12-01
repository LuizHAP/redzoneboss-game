# Data Model: Open Sign-up in Portuguese, Protected Against Abuse

No table or column changes. The feature reads existing rows and adds TypeScript types.

## Rows read

| Table / column                                     | Read by                                   | Why                                       |
| -------------------------------------------------- | ----------------------------------------- | ----------------------------------------- |
| `careers.user_id`, `careers.started_at`            | `findCareerStartLimit`                    | per-account and game-wide counts (FR-005) |
| `admins.user_id`                                   | `findCareerStartLimit` (game-wide)        | admins' careers do not count (FR-003)     |
| `feature_flags.key`, `enabled` (`auth_<provider>`) | `readOAuthProviders` (unchanged)          | provider buttons (FR-020)                 |
| `auth.users.email_confirmed_at`, `last_sign_in_at` | the cleanup counts in `abuseCost.md` only | read-only candidate counts (FR-009)       |
| `games.status`, `seasons.career_id`                | the cleanup counts only                   | "no finished game" (FR-009)               |

## Rows written by a new career (unchanged by this issue, measured by FR-008)

`startCareer` inserts, in one transaction: 1 `careers`, 1 `seasons`, the base schedule into `games`
(256 locally), 1 `team_stats` per team (32), 1 `career_players` per base player (2,536 locally) and 1
press question. `abuseCost.md` holds the measured rows and bytes per table.

## Career start limits (league)

```ts
// packages/league/src/services/career/careerStartLimits.ts
export const CAREER_START_LIMITS = {
  account: { careers: 5, windowHours: 24 },
  game: { careers: 200, windowHours: 1 },
} as const;

export type CareerLimitScope = 'account' | 'game';

export interface CareerLimitHit {
  scope: CareerLimitScope;
  /** When a pick would pass again: the oldest counted start plus the window. */
  retryAt: Date;
}

export function findCareerStartLimit(
  db: Database,
  userId: string,
  now: Date
): Promise<CareerLimitHit | null>;
```

Rules:

- Per account: refuse when `count(careers where user_id = userId and started_at > now − 24h) ≥ 5`.
  Ended careers count.
- Game-wide: refuse when `count(careers where started_at > now − 1h and user_id not in admins) ≥ 200`.
- The account check runs first; the first hit is returned.
- Not called for admins (`limited: false`) and not reached when the pick is the active career's team.

```ts
// packages/league/src/services/career/careerLimitReachedError.ts
export class CareerLimitReachedError extends Error {
  constructor(readonly scope: CareerLimitScope, readonly retryAt: Date);
}

// chooseCareerTeam gains an options argument; existing callers keep today's behaviour.
export function chooseCareerTeam(
  db: Database,
  userId: string,
  teamId: string,
  options?: { limited?: boolean; now?: Date }
): Promise<ActiveCareer>;
```

## Account copy (website)

```ts
// packages/website/game/lib/accountCopy/types.ts (shape; full words in contracts/accountCopy.md)
export interface AccountCopy {
  common: { emailLabel; emailPlaceholder; backHome; unavailableTitle; unavailableBody };
  login: {
    title;
    description;
    passwordLabel;
    passwordPlaceholder;
    forgotLink;
    submit;
    submitting;
    noAccount;
    signupLink;
    emailConfirmed;
  };
  signup: {
    title;
    description;
    passwordLabel;
    passwordPlaceholder;
    confirmLabel;
    confirmPlaceholder;
    submit;
    submitting;
    success;
    haveAccount;
    loginLink;
  };
  forgotPassword: { title; description; submit; submitting; sent; backToLogin };
  resetPassword: {
    title;
    description;
    newPasswordLabel;
    confirmLabel;
    submit;
    submitting;
    expiredLink;
    newLink;
    opening;
  };
  providers: { google; apple; discord; divider };
  errors: AuthErrorCopy;
}

export interface AuthErrorCopy {
  local: { emailRequired; passwordRequired; passwordTooShort; passwordsDiffer; captchaIncomplete };
  byCode: Record<KnownAuthErrorCode, string>; // FR-013 codes + otp_expired, flow_state_expired,
  // bad_code_verifier, email_exists
  inviteRefused: string; // unexpected_failure + "Database error saving new user"
  providerReturn: Record<OAuthErrorCode, string>; // no_invite, no_invite_apple, cancelled, failed
  general: string;
}
```

Every value is a static string. `getAccountCopy()` returns `accountCopyPtBr`.

## Auth error view (website)

```ts
// packages/website/game/lib/authErrors/types.ts
export type AuthScreen = 'login' | 'signup' | 'forgot_password' | 'reset_password';

export interface AuthErrorView {
  /** A Supabase code, a provider return code, 'invite_refused', 'local_validation' or 'unknown'. */
  code: string;
  text: string;
}

// authErrorText.ts
export function authErrorText(error: unknown): AuthErrorView;
```

`AuthErrorAlert({ screen, error: AuthErrorView | null })` renders the destructive alert and sends
`auth_error_shown { screen, code }` once per distinct error shown.

## Confirmation landing (website)

```ts
// packages/website/game/server/auth/completeEmailConfirmation.ts
type ExchangeCode = (code: string) => Promise<{ error: unknown }>;
export function completeEmailConfirmation(
  params: URLSearchParams,
  exchangeCode: ExchangeCode
): Promise<string>; // a game path: '/play', '/play/login?emailConfirmed=1', '/play/login?linkError=<code>', '/play/login'
```

`gamePaths.authConfirm = '/play/auth/confirm'`.

## CAPTCHA (website)

```ts
// packages/website/game/lib/env.ts
interface EnvConfig { /* … */ turnstileSiteKey?: string } // NEXT_PUBLIC_TURNSTILE_SITE_KEY

// packages/website/game/components/auth/captchaCheck/types.ts
export interface CaptchaState {
  required: boolean;          // a site key is set
  token: string | null;       // null until solved, after expiry or error, after reset
  onToken(token: string): void;
  onExpire(): void;
  reset(): void;              // after every Supabase answer
}

// AuthProvider
signUp(email: string, password: string, captchaToken?: string): Promise<{ error: AuthError | null }>;
signIn(email: string, password: string, captchaToken?: string): Promise<{ error: AuthError | null }>;
// passwordReset.ts
requestPasswordReset(email: string, captchaToken?: string): Promise<{ error: AuthError | null }>;
setNewPassword(password: string): Promise<{ error: AuthError | null }>;
```

The request carries `options.captchaToken` only when a token exists.

## Site game button (website)

```ts
// components/gameButton/types.ts
export interface GameButtonProps extends GameButtonState {
  placement: 'header' | 'top';
}
// components/gameButtonSlot/types.ts
export interface GameButtonSlotProps {
  placement: GameButtonProps['placement'];
  secondary?: ReactNode; // after the game button, when the game is open
  closed?: ReactNode; // instead of it, when the game is closed
}
```

## Analytics events

| Event                  | Source  | Properties                                            |
| ---------------------- | ------- | ----------------------------------------------------- |
| `auth_error_shown`     | browser | `{ screen: AuthScreen; code: string }`                |
| `career_limit_reached` | server  | `{ scope: 'account' \| 'game' }`                      |
| `link_clicked` (reuse) | browser | `link_text` Jogar/Continuar, `link_target` header/top |

## Scripts' output shapes (tools)

```ts
// signupBurst/types.ts
export interface SignupBurstTally {
  attempted: number;
  accepted: number;
  refusedByCode: Record<string, number>; // e.g. { over_request_rate_limit: 10, captcha_failed: 40 }
  firstRefusalAt: number | null; // 1-based attempt number
  accountsCreated: number; // counted in auth.users by the run's prefix
}

// careerFootprint/types.ts
export interface TableFootprint {
  table: string;
  rowsPerCareer: number;
  bytesPerCareer: number;
}
export interface CareerFootprint {
  tables: TableFootprint[];
  rowsPerCareer: number;
  bytesPerCareer: number;
  megabytesPer1000Careers: number;
}
```

## Configuration values

| Setting (local `config.toml` / production panel)        | Value                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------- |
| `[auth.rate_limit] sign_in_sign_ups` (per 5 min per IP) | 30                                                                        |
| `[auth.rate_limit] token_verifications`                 | 30                                                                        |
| `[auth.rate_limit] email_sent` (per hour)               | 30 (production: within the Resend plan)                                   |
| `[auth.email] enable_confirmations`                     | local `false`; production on                                              |
| `[auth.captcha]`                                        | local commented (Turnstile test secret); production off until the founder |
| Site URL / redirect allow list                          | `https://redzoneboss.com/play`, `https://redzoneboss.com/play/**`         |
| Email subjects                                          | `contracts/authEmails.md`                                                 |
