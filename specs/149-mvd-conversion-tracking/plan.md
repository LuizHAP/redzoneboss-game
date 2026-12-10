# Implementation Plan: Tell mamãe virei dev About Sign-Ups That Came From the Redzone Boss Listing

**Branch**: `lpansarini/red-149-avisar-ao-mamae-virei-dev-os-cadastros` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/149-mvd-conversion-tracking/spec.md`

## Summary

A person who clicks "Visitar" in the Redzone Boss listing at mamãe virei dev arrives with `mvd_cid`
in the address. The site hands the id to the panel's own script (`conv.js`) so that it keeps it,
and when that person finishes a game account, the site loads the same script with
`data-evento="cadastro"`, which tells Hermes. Nobody else triggers anything outward, and the whole
feature is off wherever `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` is unset.

Technical approach (details and rejected alternatives in `research.md`):

- **One module owns everything the code assumes about `conv.js`**: `lib/mvd/keptMvdId.ts` holds the
  storage names (`localStorage` and cookie `mvd_cid`), reads "is an id kept" and removes it. The
  script's address, the key and the event name live in `lib/mvd/mvdConfig.ts`. No other file
  names a storage key or an address (R1, R2).
- **The script is added by our own code as a DOM element** (`lib/mvd/loadMvdScript.ts`), not with
  Next's `<Script>`. Next keeps a cache by `src` (`node_modules/next/dist/client/script.js`,
  `ScriptCache`) and returns without a new element when the `src` was loaded, so the conversion tag
  would be skipped after the plain tag ran in the same page session (FR-006). A fresh element
  always runs, and `document.currentScript` works for it (R3).
- **Keeping the id** (US1): `MvdIdCapture` (client component) is mounted once in the root layout
  `app/layout.tsx`. In an effect it reads `window.location.search`; with a valid id (exactly 16
  letters or digits, one occurrence) it loads the plain tag. No valid id, nothing (R4).
- **The entry's redirects** (FR-004): `app/play/page.tsx` carries a valid `mvd_cid` through each of
  its redirects with `appendMvdCid`, decided by `mvdCidToCarry` (key set, no `Sec-GPC`, valid id).
  The closed game's rewrite to `/maintenance` keeps the address, and that page sits under the root
  layout, so it needs nothing (R5).
- **The conversion** (US2): `verifyPlayer` exposes `signupCountedAt` (the request that sets it
  counts as now). `PlayerGameShell` asks `isMvdConversionDue(player)` (key set, no `Sec-GPC`,
  `signupCountedAt` in the last 24 hours) and mounts `MvdConversion` only then. The component, on
  mount, loads the conversion tag when an id is kept (or in the address); on the script's `load` it
  removes the kept id and sends the browser event `mvd_conversion_sent` (R6, R7, R8).
- **Privacy** (US3): the key switch, `navigator.globalPrivacyControl` in the browser and `Sec-GPC`
  on the server, and a paragraph in the privacy policy with `PRIVACY_UPDATED_AT` bumped. The owner
  approves the wording in the pull request (R9, `contracts/privacyPolicy.md`).
- **Measurement** (US4): `mvd_conversion_sent` in `eventProperties.ts` and `eventCatalog.ts`, and a
  chart `mvd_conversions_sent` on the acquisition dashboard (`contracts/mvdConversionSent.md`).

No schema change, no migration, no new dependency.

## Answers to the points the spec left to the plan

1. **Next's `<Script>` dedupes a `src` per page session (FR-006).** Confirmed in Next 16.4.6:
   `ScriptCache.has(src)` returns the existing promise and adds no element. The plan does not use
   `<Script>`: `loadMvdScript` creates the element, and dedupes by itself on `src` plus the
   presence of `data-evento` (R3).
2. **`/play` drops the query on redirect (FR-004).** The entry page already reads `searchParams`
   for `returnUrl`; it reads `mvd_cid` there too and appends it to the target of each redirect.
   Only the entry page is in scope, as the spec's three cases (no session, no username or
   franchise, closed game) are exactly its redirects. Deep game addresses that bounce to the login
   through `requirePlayer` lose the query as before; see Open questions Q1 (R5).
3. **Global Privacy Control (FR-012).** Browser: `isGlobalPrivacyControlOn()` reads
   `navigator.globalPrivacyControl === true`, like `AccountOriginCapture`. Server: `Sec-GPC: 1`
   through `headers()`, like `readRequestAccountOrigin`. With GPC, nothing is loaded, nothing is
   carried, and a kept id is removed (R9).
4. **Removing the kept id after the conversion script loads (FR-010).** The `load` event fires
   after `conv.js` ran, and the script sends its request while it runs (observed), so the id is
   read before it is removed. The removal is `forgetKeptMvdId()`, in the one module that knows the
   storage names. A script that fails keeps the id and nothing retries in a loop (R7).
5. **`NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` is inlined at build time.** An owner step, not code: set the variable
   in the Vercel project, then publish again (`yarn ship <PR>` or `yarn deploy:website`, a new
   build); changing it in Vercel alone changes nothing already deployed. The same holds locally:
   the running dev server reads `.env.development.local` when it starts, so the owner restarts it
   (the agent never does). Listed in `quickstart.md` section 3 and in the pull request body.
6. **Are `conv.js`'s storage names an assumption the code depends on?** Yes: `hasKeptMvdId` and
   `forgetKeptMvdId` read and remove `mvd_cid` from `localStorage` and from the cookie, which is
   observed behaviour of an unpublished script. They are isolated in `lib/mvd/keptMvdId.ts`
   (`contracts/convScript.md`). If the script changes its storage, the check fails safe: no kept
   id is found, no conversion is loaded, nothing breaks, and the only symptom is a falling count
   in Hermes against `account_created`, which the new chart shows.

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js 16 App Router (Server Components, client
components with effects), Node 22

**Primary Dependencies**: none new. `next/headers` (`headers()` for `Sec-GPC`), `next/navigation`
(`redirect`), `posthog-js` through `trackEvent`, Vitest and Testing Library

**Storage**: none of ours. `conv.js` keeps the id in `localStorage` and a cookie, both named
`mvd_cid`, 30 days; the code only reads whether one is kept and removes it

**Testing**: Vitest in the website workspace. `site` project (node, jsdom by pragma): `lib/mvd`,
`components/mvdIdCapture`, `app/layout`, `components/privacyPolicy`, `lib/analytics`. `game` project
(jsdom): `game/components/mvdConversion`, `game/components/playerGameShell`, `app/play/page`.
`server` project (node, PGlite): `game/server/mvd`, `game/server/session/verifyPlayer`. Manual check
in the Orca browser (`quickstart.md` section 3)

**Target Platform**: the site, the maintenance page, the ranking, cards, groups and the game in the
browser; the game's server render for the window and the entry's redirects

**Project Type**: web application in a Yarn monorepo; this feature touches only `packages/website`

**Performance Goals**: nothing is added to a page without a valid id or a due conversion; the
script is async and loaded from an effect, so first paint and hydration are untouched

**Constraints**: no `Content-Security-Policy` today, so nothing blocks `mamaevireidev.com.br`; a
visitor who blocks the script sees no difference (FR-011); no cookie or storage of our own

**Scale/Scope**: 9 new source files in `lib/mvd` and `game/server/mvd` plus 2 components, 5 edited
files (`app/layout.tsx`, `app/play/page.tsx`, `playerGameShell.tsx`, `verifyPlayer.ts`,
`session/types.ts`), the policy, the catalog and one chart

## Constitution Check

_GATE: passes before Phase 0, re-checked after Phase 1._

- **I. Spec-Driven from Linear**: pass. The spec holds the issue verbatim and its three
  clarifications. Every file in Project Structure maps to an FR (table below). Nothing outside the
  spec is built: no server option, no `valor`, no other event, no change to `rzb_origin` or to
  `ACCOUNT_ORIGIN_ENABLED`.
- **II. Tested Rules**: pass. Every behaviour has a test written first (`tasks.md`), and the revert
  check in `quickstart.md` section 2 names, for each behaviour, the test that must fail without it.
  No statistical output. Tests assert what the visitor sees (the script element and its
  attributes, the kept id removed, the redirect address) and what is sent (`trackEvent`), not
  intermediate state.
- **III. Code Organization**: pass. camelCase folders and files named for one job, no `index`, no
  barrel, types in `lib/mvd/types.ts`, every component under 200 lines (both are under 40). No
  comment narrates the change; the few comments say why (the storage names are observed, the
  window tolerates a clock skew).
- **IV. Server-Authoritative, Deterministic Simulation**: not applicable. No game state is read or
  invented; the server only decides whether the conversion is due.
- **V. Isolated Environments and Versioned Data**: pass. No schema change and no migration. Local
  tests and manual checks run on the local Supabase with a fake key and a fake id; the real key is
  never used from a developer machine, so no real conversion reaches Hermes.
- **VI. Measured Features**: pass with one recorded deviation. `mvd_conversion_sent` is in
  `eventProperties.ts` and `eventCatalog.ts`, sent only through `trackEvent`, with a chart on the
  acquisition dashboard and `/sync-dashboards` after the merge. The event is a browser event, not a
  server event, which the principle prefers for funnel events; see Complexity Tracking.

### Scope map

| Change                                                                             | Serves                 |
| ---------------------------------------------------------------------------------- | ---------------------- |
| `lib/mvd/mvdConfig.ts`, `.env.example`                                             | FR-001, FR-002         |
| `lib/mvd/isMvdCid.ts`, `readMvdCidFromSearch.ts`                                   | FR-003, FR-005         |
| `lib/mvd/keptMvdId.ts`                                                             | FR-006, FR-010         |
| `lib/mvd/loadMvdScript.ts`, `types.ts`                                             | FR-003, FR-006, FR-011 |
| `components/mvdIdCapture/mvdIdCapture.tsx`, `app/layout.tsx`                       | FR-003, FR-005         |
| `lib/mvd/appendMvdCid.ts`, `game/server/mvd/mvdCidToCarry.ts`, `app/play/page.tsx` | FR-004                 |
| `session/types.ts`, `verifyPlayer.ts`, `game/server/mvd/newAccountWindow.ts`       | FR-006, FR-007, FR-009 |
| `game/server/mvd/isMvdConversionDue.ts`, `playerGameShell.tsx`                     | FR-006, FR-008, FR-009 |
| `game/components/mvdConversion/mvdConversion.tsx`                                  | FR-006, FR-008, FR-010 |
| `lib/mvd/isGlobalPrivacyControlOn.ts` and the guards in the four readers           | FR-012                 |
| `components/privacyPolicy/privacySections.ts`                                      | FR-013                 |
| `eventProperties.ts`, `eventCatalog.ts`, `acquisitionDashboard.ts`, snapshot       | FR-015                 |
| the tests of every item above                                                      | FR-014                 |

## Project Structure

### Documentation (this feature)

```text
specs/149-mvd-conversion-tracking/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions R1 to R10
├── data-model.md        # The id, the kept id, the window, the player's new field
├── quickstart.md        # Automated commands, revert check, manual scenarios, owner steps
├── contracts/
│   ├── convScript.md           # The tag, what conv.js does, the one module that assumes it
│   ├── gameEntryRedirects.md   # What /play carries and when, the helpers' signatures
│   ├── mvdConversionSent.md    # The event, its catalog entries, the chart
│   └── privacyPolicy.md        # The draft wording the owner approves in the PR
└── tasks.md
```

### Source Code (repository root)

`W/` is `packages/website/`.

```text
W/lib/mvd/
├── types.ts                         # MvdScriptOptions
├── mvdConfig.ts                     # MVD_SCRIPT_SRC, MVD_CID_PARAM, MVD_CONVERSION_EVENT, mvdKey()
├── isMvdCid.ts                      # exactly 16 letters or digits
├── readMvdCidFromSearch.ts          # the address's id, only when it appears once and is valid
├── keptMvdId.ts                     # the only file that names conv.js's storage
├── loadMvdScript.ts                 # adds the tag as a DOM element, dedupes by itself
├── appendMvdCid.ts                  # adds mvd_cid to a game path, keeping its query and hash
├── isGlobalPrivacyControlOn.ts      # navigator.globalPrivacyControl === true
└── *.test.ts                        # next to each

W/components/mvdIdCapture/
├── mvdIdCapture.tsx                 # client, mounted in the root layout
└── mvdIdCapture.test.tsx

W/game/components/mvdConversion/
├── mvdConversion.tsx                # client, mounted by PlayerGameShell when due
└── mvdConversion.test.tsx

W/game/server/mvd/
├── newAccountWindow.ts              # MVD_CONVERSION_WINDOW_MS, isWithinNewAccountWindow
├── isMvdConversionDue.ts            # key set, no Sec-GPC, inside the window
├── mvdCidToCarry.ts                 # key set, no Sec-GPC, valid id, else null
└── *.test.ts

W/app/layout.tsx                     # edited: mounts MvdIdCapture
W/app/layout.test.tsx                # new
W/app/play/page.tsx                  # edited: carries the id through its redirects
W/app/play/page.test.tsx             # edited
W/game/components/playerGameShell/playerGameShell.tsx        # edited: mounts MvdConversion when due
W/game/components/playerGameShell/playerGameShell.test.tsx   # edited
W/game/server/session/types.ts       # edited: VerifiedPlayer.signupCountedAt
W/game/server/session/verifyPlayer.ts                        # edited: fills it
W/game/server/session/verifyPlayer.test.ts                   # edited
W/components/privacyPolicy/privacySections.ts                # edited: paragraph, PRIVACY_UPDATED_AT
W/components/privacyPolicy/privacySectionsMvd.test.ts        # new
W/lib/analytics/eventProperties.ts, eventCatalog.ts          # edited: mvd_conversion_sent
W/lib/analytics/dashboards/acquisitionDashboard.ts           # edited: one chart
W/lib/analytics/dashboards/acquisitionDashboard.test.ts      # edited
W/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap   # updated, acquisition only
.env.example                         # edited: NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN=
```

Every path above is an existing file or a new file in the folder its kind already lives in
(`lib/<topic>/`, `components/<name>/`, `game/components/<name>/`, `game/server/<topic>/`).

**Structure Decision**: browser and shared pieces in `lib/mvd` (the site's `lib`, alias `@/lib`,
used by the game too, as `lib/campaign` is); the root-layout component in the site's
`components/`; the conversion component under the game, next to the shell that mounts it; the two
server decisions under `game/server/mvd`, next to `game/server/accountOrigin`.

## Open questions

None block the build. For the owner to confirm in the pull request:

- **Q1. Deep game addresses.** `/play/roster?mvd_cid=...` without a session is sent to the login by
  `requirePlayer` (and four other pages) with the `returnUrl` and no `mvd_cid`. Only the entry
  page `/play` carries the id, which is what FR-004's three cases name. The listing's "Visitar"
  address is not in the issue; if it can be a deep game address, a later issue should carry the id
  through those redirects too. Default: leave as is.
- **Q2. The window is 24 hours** (spec Assumptions); one constant, `MVD_CONVERSION_WINDOW_MS`.
- **Q3. Policy wording** in `contracts/privacyPolicy.md`, including the sentence that mamãe virei
  dev's server sees the visitor's IP and browser when the script loads. Approval is in the PR.

## Risks

- `conv.js` is unpublished and may change its storage names or its trigger. Mitigation: one
  module, T002 re-reads the script before the build, and the new chart shows a gap.
- In-place sign-in does not re-render the game layout: with local confirmations off, the signup
  screen signs the person in and navigates inside the app, so `due` is computed on the next full
  page load, still inside the 24 hours. Production confirms by an emailed link or a provider
  callback, both full loads. Quickstart section 3 reloads after the local sign-up.
- Hermes counts a (cid, event) pair once, so a double send is harmless to the count; the removal of
  the kept id is for privacy and to avoid reading storage on every page.

## Complexity Tracking

| Violation                                                                                            | Why Needed                                                                                                                                     | Simpler Alternative Rejected Because                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mvd_conversion_sent` is a browser event; principle VI prefers server events for funnel and outcomes | Only the browser knows the script ran. The server-side count of the same moment is `account_created`; the gap between them is what is measured | A server event would say a conversion was due, not that it went out, and would hide the blocked browsers and the other-device sign-ups the owner wants to see (spec, Measurement) |
