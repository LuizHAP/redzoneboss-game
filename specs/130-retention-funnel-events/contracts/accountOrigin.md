# Contract: Account origin (switch, reading, cookie, server)

## Switch

`packages/website/lib/campaign/accountOriginSwitch.ts`:

```ts
export const ACCOUNT_ORIGIN_ENABLED = false;
```

Turning it on is one change to this line, in the pull request that publishes the
founder-approved policy text (`components/privacyPolicy/privacySections.ts` and
`PRIVACY_UPDATED_AT`; spec Assumptions, PENDING FOUNDER). Every reader below checks it first and
returns before touching the address, the referrer, the cookie or the request headers.

## Reading and cleaning (shared by browser and server)

`readCampaign` (`lib/campaign/readCampaign.ts`) and `cleanCampaign` **do not change**. The waiting
list keeps using them as today (FR-018).

```ts
// lib/campaign/readAccountOrigin.ts
export function readAccountOrigin(
  search: string, // location.search
  referrer: string, // document.referrer
  ownHost: string // location.host
): AccountOrigin | null; // null when all four fields are null

export function cleanAccountOrigin(values: unknown): AccountOrigin | null; // server re-check

// lib/campaign/externalReferrerDomain.ts
export function externalReferrerDomain(referrer: string, ownHost: string): string | null;
```

| Input                                                                                                                                 | Result                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `?utm_source=x&utm_medium=social&utm_campaign=perfil`, no referrer                                                                    | `{ utmSource: 'x', utmMedium: 'social', utmCampaign: 'perfil', referrerDomain: null }` |
| `?ref=quarta-pra-uma&utm_source=x`                                                                                                    | `utmSource: 'quarta-pra-uma'`                                                          |
| `?utm_source=a@b.com`                                                                                                                 | `utmSource: null` (any `@` dropped)                                                    |
| `utm_source` blank or over 100 characters                                                                                             | `utmSource: null` (`readCampaign`'s rule)                                              |
| no query, referrer `https://t.co/abc?x=1`                                                                                             | `{ ..., referrerDomain: 't.co' }`                                                      |
| referrer `https://redzoneboss.com/...`, `https://www.redzoneboss.com/`, own host, `http://localhost:3000/`                            | `referrerDomain: null`                                                                 |
| referrer with an IP-literal host (`http://192.168.0.1/`, `https://[2001:db8::1]/`) or loopback (`http://127.0.0.1/`, `http://[::1]/`) | `referrerDomain: null` (added after review)                                            |
| no query, no referrer                                                                                                                 | `null`                                                                                 |

## Browser capture

`packages/website/components/accountOriginCapture/accountOriginCapture.tsx` (client):

```tsx
export function AccountOriginCapture({ forget = false }: { forget?: boolean }): null;
```

On mount, in order: switch off → nothing. `forget` → delete the cookie. GPC
(`navigator.globalPrivacyControl === true`) → delete the cookie (corrected after review: a kept
origin is dropped once the browser asks not to be tracked). Cookie present → nothing, before the
address or the referrer is read (the first visit wins). Otherwise `readAccountOrigin(...)` and,
when not null, set the cookie.

Mounted in `app/(site)/layout.tsx` and `app/ranking/layout.tsx` without `forget`, and in
`game/components/playerGameShell/playerGameShell.tsx` as
`<AccountOriginCapture forget={player !== null} />`.

Cookie store: `lib/campaign/accountOriginCookie.ts`:

```ts
export const ACCOUNT_ORIGIN_COOKIE = 'rzb_origin';
export const ACCOUNT_ORIGIN_MAX_AGE_SECONDS = 2_592_000;
export function encodeAccountOrigin(origin: AccountOrigin): string;
export function decodeAccountOrigin(value: string | undefined): AccountOrigin | null; // via cleanAccountOrigin
export function keepFirstAccountOrigin(origin: AccountOrigin): void; // document.cookie, only when absent
export function forgetAccountOrigin(): void; // Max-Age=0
```

## Server

```ts
// game/server/accountOrigin/readRequestAccountOrigin.ts
export async function readRequestAccountOrigin(): Promise<AccountOrigin | null>;
```

Switch off → `null`, before `cookies()` and `headers()` are called. `Sec-GPC: 1` → `null`.
Otherwise `decodeAccountOrigin(cookie)`.

```ts
// game/server/analytics/countNewAccount.ts (signature extended)
export async function countNewAccount(
  db: Database,
  authUserId: string,
  origin: AccountOrigin | null
): Promise<SignInMethod | null>;
```

The same single `update ... where signup_counted_at is null` also sets the four `signup_*`
columns (nulls for `null`).

`verifyPlayer`: when `signupCountedAt === null`, it reads the origin, calls `countNewAccount`, and
on a method sends
`account_created { method, utm_source, utm_medium, utm_campaign, referrer_domain }` through
`accountOriginProperties(origin)` (`lib/analytics/accountOriginProperties.ts`, which maps
camelCase to the event's snake_case, nulls when `origin` is `null`).
