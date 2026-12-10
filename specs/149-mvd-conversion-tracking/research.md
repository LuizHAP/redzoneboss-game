# Research: Tell mamãe virei dev About Sign-Ups That Came From the Redzone Boss Listing

Read in the worktree on 2026-12-08, on top of the findings already in `spec.md`.

## R1. One module owns the assumptions about `conv.js`

**Decision**: `lib/mvd/keptMvdId.ts` is the only file that names `conv.js`'s storage (`localStorage`
key `mvd_cid`, cookie `mvd_cid`). It exports `hasKeptMvdId()` and `forgetKeptMvdId()`. The script's
address, the parameter name, the event name and the key reader live in `lib/mvd/mvdConfig.ts`.

**Rationale**: `conv.js` is unpublished; its storage names are observed behaviour. The two things the
code must know (is an id kept, remove it) are the only places those names matter, so a change in the
script is a change in one file, and a test file next to it documents the observed behaviour. If the
names change, the failure is safe: no id is found, no conversion tag is loaded, nothing breaks.

**Alternatives considered**:

- Keep our own copy of the id (our cookie): rejected by the spec ("the id is kept by the script
  itself"); it would also make us the holder of a value that must follow GPC and the policy on its
  own.
- Always load the conversion tag and let `conv.js` decide whether an id exists: rejected. It would
  contact mamãe virei dev for every new account, including those that did not come from there, which
  breaks "nobody else triggers anything outward" (clarification 2).

## R2. The key is read at call time from `process.env.NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN`

**Decision**: `mvdKey()` returns the trimmed value or `null` for unset or empty (`isPresent`). It is
a function, not a module constant.

**Rationale**: Next inlines `process.env.NEXT_PUBLIC_*` at build time wherever the literal
expression appears, in browser and server bundles alike, so a function works in production. Tests
stub the variable with `vi.stubEnv` per case without module resetting. FR-001: unset means no code of
the feature adds a script, reads a cookie, removes one or sends an event, and the two server helpers
also return "no".

**Alternatives considered**: a module constant (like `ACCOUNT_ORIGIN_ENABLED`) needs `vi.mock` with a
hoisted getter in every test; a runtime config endpoint was rejected as machinery for one public
string.

**Owner step**: the value is baked in by the build. Set it in Vercel (Production only; Preview stays
off), then publish again. Changing it without a new build changes nothing.

## R3. The tag is a DOM element made by our code, not Next's `<Script>`

**Decision**: `loadMvdScript({ key, event?, onLoad? })` creates a `script` element with `src`,
`async`, `data-k` and, for the conversion, `data-evento="cadastro"`, and appends it to
`document.head`. Before that it looks for a script with the same `src` and the same presence of
`data-evento` already in the document and, if found, returns. No `data-valor` is ever set.

**Rationale**: Next 16.4.6's `client/script.js` keeps `ScriptCache` by `src`; when the `src` was
loaded it attaches handlers to the old promise and adds no element, so the conversion tag would not
run after the plain tag did in the same page session (US2 scenario 3, FR-006). A new element always
runs, and `document.currentScript`, which `conv.js` reads, is set for a classic async script
inserted this way. The own dedupe keeps React StrictMode's double effect in development from adding
two tags, and keeps two mounts from sending twice.

**Alternatives considered**:

- `<Script id=... data-evento=...>`: the cache is by `src`, so an `id` does not help (see
  `script.js`, `ScriptCache.has(src)`).
- A cache-busting query on the `src` for the conversion (`conv.js?e=cadastro`): changes the address
  the panel documents, and the server may not ignore it.
- Calling the panel's `/api/conv` ourselves with `fetch`: that is the undocumented "Servidor"-like
  call the owner postponed (clarification 1).

## R4. Keeping the id: one client component in the root layout, once per document

**Decision**: `MvdIdCapture`, mounted in `app/layout.tsx`, runs an effect once. With key set and no
GPC, it reads `window.location.search` through `readMvdCidFromSearch`; with a valid id it loads the
plain tag. A valid id is `^[A-Za-z0-9]{16}$` and the address must hold `mvd_cid` exactly once, so
`?mvd_cid=a&mvd_cid=b`, spaces, `<` and 15 or 17 characters are ignored.

**Rationale**: the root layout wraps the site, the ranking, the cards, the groups, the maintenance
page, the game and `/admin`, so FR-003's "one mount point" holds. The listing's click opens a new
document, so one read on mount is enough; a client-side navigation to an address with the id (nothing
in the product produces one) is not followed, which avoids `useSearchParams` and its Suspense
boundary in the root layout. The component renders nothing and reads no cookie, storage or referrer.

**Alternatives considered**: the proxy (`proxy.ts`) writing our own cookie on the server: rejected
(R1, and it would act before GPC is read in the browser); mounting per area like
`AccountOriginCapture`: rejected, four mount points and a risk of missing an area.

## R5. `/play` carries the id through its own redirects

**Decision**: `app/play/page.tsx` reads `mvd_cid` from `searchParams` beside `returnUrl`, asks
`mvdCidToCarry(raw)` and, when it answers an id, appends it to every redirect target with
`appendMvdCid(path, cid)`: login, maintenance, username (and its `returnUrl`), the valid
`returnUrl`, franchise and dashboard. The helper keeps the target's own query and hash, replaces an
existing `mvd_cid`, and only a valid id is ever appended. The closed game's rewrite in `proxy.ts`
keeps the address, so `/maintenance?mvd_cid=...` reaches the root layout with no change.

**Rationale**: FR-004 lists three cases (no session, no username or franchise, closed game); they
are the entry page's redirects. `mvdCidToCarry` returns `null` when the key is unset or the request
sends `Sec-GPC: 1`, so the id is not even copied into addresses for those. Landing on
`/play/login?mvd_cid=...` makes `MvdIdCapture` do the rest.

**Alternatives considered**:

- Request header from the proxy plus a helper in every `redirect()` (about 20 sites): rejected as a
  broad change for addresses the spec does not name.
- Redirect responses that set a cookie: rejected (R1).
- Leave deep game addresses as they are: chosen, and listed as Q1 in `plan.md`.

## R6. Where the conversion is decided: the game layout, from `signup_counted_at`

**Decision**: `verifyPlayer` returns `signupCountedAt: Date`: the stored value, or `new Date()`
when this very request found it `null` (it is about to be set by `countNewAccount`, here or by a
concurrent request). `PlayerGameShell` computes `isMvdConversionDue(player)` and renders
`<MvdConversion />` only when true.

**Rationale**: the confirmation link and the provider callback are routes that redirect, `/play` only
redirects, and the request that counts the account may render nothing, so "the first page rendered
in the game" cannot be the counting request alone. The 24-hour window from `signup_counted_at` covers
the request that counts it (FR-007), the redirect chain, a person who confirms the next morning, and
a sign-in that does not re-render the layout (local with confirmations off; the next full load is
inside the window). The layout is rendered once per document load and persists over client
navigation, so the effect runs once per document; the removal of the kept id (R7) stops later loads.
A negative age (clock skew between the database and the server) counts as inside the window.

**Alternatives considered**:

- Hang the conversion on the request that counted the account (`method !== null`): rejected, that
  request can be a redirect that renders nothing.
- A new column `mvd_conversion_sent_at`: rejected, a migration for a value the browser can already
  tell (the kept id) and Hermes dedupes.
- Send from the server with `account_created`: that is the "Servidor" option, postponed.

## R7. After the conversion script loads: remove the id, send the event, never retry

**Decision**: `MvdConversion`'s `onLoad` calls `forgetKeptMvdId()` and
`trackEvent('mvd_conversion_sent')`. An `error` is ignored: no event, the id stays, no retry. The
next document load in the window tries again.

**Rationale**: `conv.js` reads the id and sends its request while it runs, before `load` fires, so
removing it afterwards cannot lose this conversion (observed on 2026-12-07; T002 re-reads the
script). A blocked script never fires `load`, so no event is sent for it and the player sees nothing
(FR-011). Hermes counts a (cid, event) pair once, so a repeat after a lost `load` is harmless.

**Accepted edge**: a new account whose first game address also carries a valid id loads both tags;
if the plain tag runs after the conversion tag, `conv.js` saves the id again from the address and the
next load sends once more. Hermes counts it once and it needs a new-account visitor opening a fresh
listing link within a day.

## R8. `mvd_conversion_sent` is a browser event with no properties

**Decision**: `NoProperties` in `BrowserEventProperties`, `source: 'browser'`, description in the
catalog, sent through `trackEvent`. The chart `mvd_conversions_sent` is added to the acquisition
dashboard, after `accounts_created_by_method`, so that the existing test (the season-card charts come
last) stays true, and the `existingDashboards` snapshot is updated for the acquisition dashboard only.

**Rationale**: only the browser knows the script ran; see Complexity Tracking in `plan.md`. The
snapshot file is a record of the declared charts that earlier issues updated when they added charts
(RED-145, RED-111); the diff must show only the new chart.

**Alternatives considered**: a server event (says "due", not "sent"); no event (the owner could not
reconcile Hermes against `account_created`).

**Related finding**: `PostHogPageView` sends `$current_url` with the full query, so a visit with
`mvd_cid` in its address already reaches PostHog as part of `$pageview`, as the UTMs do. This feature
adds no property carrying the id, but the spec's sentence "never sent to PostHog" is not true of the
address; see the report to the owner.

## R9. Global Privacy Control and the key off-switch

**Decision**: browser `isGlobalPrivacyControlOn()` is `navigator.globalPrivacyControl === true`; server
helpers read `Sec-GPC` from `headers()`. Order inside each reader: key unset, return (touch
nothing); GPC on, remove a kept id and return (browser) or answer "no" (server); then the work. The
removal on GPC exists in `MvdIdCapture` and `MvdConversion`, the two browser readers.

**Rationale**: same behaviour as `AccountOriginCapture` and `readRequestAccountOrigin`, so the owner
has one mental model. The test with the key unset spies on `localStorage`, `document.cookie` and
`URLSearchParams.get` as `accountOriginCapture.test.tsx` does.

## R10. Privacy policy text and date

**Decision**: add one item to "O que guardamos", one to "Para que usamos", one to "Por quanto tempo",
extend the "Com quem compartilhamos" paragraph with mamãe virei dev and one sentence about GPC, and
set `PRIVACY_UPDATED_AT` to `'8 de dezembro de 2026'` (the date of the change; adjust at merge if the
PR lands later). Draft wording in `contracts/privacyPolicy.md`, marked **PENDING OWNER**: the owner
approves it in the pull request. The key is set in the real environment only after that.

**Rationale**: clarification 3. The text says honestly that loading the script lets mamãe virei dev's
server see the visitor's IP and browser, which is true of any third-party script and is the only
thing sent besides the id and the event. The tests assert the structure (where the mention sits and
that the date moved), not whole sentences.

**Alternatives considered**: a policy-only change before the code (the owner chose one PR); a switch
constant like `ACCOUNT_ORIGIN_ENABLED` (the key is already the switch).
