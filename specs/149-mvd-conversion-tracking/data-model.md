# Data Model: Tell mamãe virei dev About Sign-Ups That Came From the Redzone Boss Listing

No table, column or migration changes, and nothing new is stored by our code. This file fixes the
shapes the code relies on.

## The id (`mvd_cid`)

| Rule                                        | Value                                                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Valid                                       | `^[A-Za-z0-9]{16}$`, ASCII                                                                    |
| In the address                              | `mvd_cid` appears exactly once; two or more occurrences count as none                         |
| Where it comes from                         | the "Visitar" click on the listing, with the UTMs                                             |
| Where it is read                            | `window.location.search` (browser), the `searchParams` of `/play` (server, to carry it)       |
| Never stored by us, never an event property | the browser's storage holds it through `conv.js`; the PostHog `$pageview` address may show it |

## The kept id (held by `conv.js`)

Observed on 2026-12-07; the only module that knows it is `lib/mvd/keptMvdId.ts`.

| Place          | Name      | Written by `conv.js`                         | Read and removed by us                                         |
| -------------- | --------- | -------------------------------------------- | -------------------------------------------------------------- |
| `localStorage` | `mvd_cid` | when the address has a valid id              | `hasKeptMvdId()`, `forgetKeptMvdId()`                          |
| cookie         | `mvd_cid` | `Path=/`, 30 days, `SameSite=Lax`, host-only | `hasKeptMvdId()`, `forgetKeptMvdId()` (`Max-Age=0`, same path) |

Ours, not `conv.js`'s: `localStorage` `rzb_mvd_conversion_sent` = `'1'`, written when the conversion
tag loads and never removed. It holds no id; it stops a second conversion from this browser.

`hasKeptMvdId()` is true when either place holds a valid id. Blocked storage or cookies are caught and
count as "not kept".

States of the kept id for one browser:

```text
none --(page with a valid id and the key, no GPC: plain tag runs)--> kept
kept --(conversion tag loaded)--> none
kept --(GPC on a page that mounts MvdIdCapture or MvdConversion)--> none
kept --(30 days)--> none
```

## The new-account window

| Field                      | Source                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `signupCountedAt`          | `users.signup_counted_at`, set once by `countNewAccount` when the account is first seen |
| `MVD_CONVERSION_WINDOW_MS` | `24 * 60 * 60 * 1000`, one constant in `game/server/mvd/newAccountWindow.ts`            |
| In the window              | `now - signupCountedAt < MVD_CONVERSION_WINDOW_MS`                                      |

A `signupCountedAt` slightly in the future (clock skew between the database and the server) is in the
window.

## `VerifiedPlayer` gains one field

```ts
// game/server/session/types.ts
/** When the account was first counted as new; the request that counts it reads it as now */
signupCountedAt: Date;
```

`verifyPlayer` fills it from the row it already selects (`users.signupCountedAt`), and with
`new Date()` when the row's value is `null`: that request goes on to count the account (or a
concurrent one already did), so the account is new now. It adds no query, and the value is never
`null`, so the type is `Date`.

## The conversion tag

| Attribute     | Plain (keeps the id) | Conversion       |
| ------------- | -------------------- | ---------------- |
| `src`         | `MVD_SCRIPT_SRC`     | `MVD_SCRIPT_SRC` |
| `async`       | yes                  | yes              |
| `data-k`      | the key              | the key          |
| `data-evento` | absent               | `cadastro`       |
| `data-valor`  | never                | never            |

## Environment

| Name                                  | Where                          | Value                                                                      |
| ------------------------------------- | ------------------------------ | -------------------------------------------------------------------------- |
| `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` | `.env.example` (empty), Vercel | the public snippet key; unset or empty turns every part of the feature off |
