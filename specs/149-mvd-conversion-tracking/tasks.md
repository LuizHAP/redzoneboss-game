---
description: 'Task list for RED-149: tell mamãe virei dev about sign-ups that came from the Redzone Boss listing'
---

# Tasks: Tell mamãe virei dev About Sign-Ups That Came From the Redzone Boss Listing

**Input**: Design documents from `specs/149-mvd-conversion-tracking/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code. Each test task ends with its **Revert check**: the behaviour to remove from the source to
see that test fail with the named symptom; `quickstart.md` section 2 holds the same table for the
final proof.

**Organization**: grouped by user story, in the spec's priority order. Paths are from the repository
root; `W/` stands for `packages/website/`. Website tests run with
`yarn workspace @endzone/website run test <path>`. Browser tests mock `@/lib/analytics/trackEvent`;
tests that need the key use `vi.stubEnv('NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN', 'pk_test_local_000000000000')` and
`vi.unstubAllEnvs()` after each; jsdom tests set `// @vitest-environment jsdom` in the `site`
project. The test id is `AbCd1234EfGh5678`. Add no comment that narrates a task or cites an FR or
task ID; a comment is only for a non-obvious why. Never start the site's dev server, never use the
real key, never commit or touch Linear. Do not touch `W/lib/campaign/`,
`W/components/accountOriginCapture/`, `W/components/campaignCapture/`, `W/proxy.ts`,
`W/lib/analytics/featureCatalog.ts`, `W/components/postHogProvider/` or any other spec's folder.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree, a green baseline and a fresh read of the script the code assumes

- [x] T001 In `.worktrees/red-149`, run `yarn install` (with `GITHUB_PACKAGES_TOKEN` exported as in `CLAUDE.md`) and copy `.env` and `.env.development.local` from the main checkout; then run the baseline `yarn workspace @endzone/website run test lib/analytics components/privacyPolicy components/accountOriginCapture app/play game/components/playerGameShell game/server/session` and record any failure that already exists before going on
- [x] T002 Read the script once with `curl -s https://mamaevireidev.com.br/conv.js` into the scratchpad (a read only, never run it) and compare it with `contracts/convScript.md`: the 16-character rule, the `localStorage` and cookie name `mvd_cid`, the cookie attributes, `data-evento` and `data-k`, the `api/conv` parameters, that the request is issued while the script runs. If anything differs, stop and report it before T005

**Checkpoint**: baseline known, the assumptions about `conv.js` confirmed

---

## Phase 2: Foundational

**Purpose**: the pieces every story reads: the key and constants, the id rules, the one module that
knows the storage, the env example and the event's type

**CRITICAL**: no story starts before this phase is done.

- [x] T003 [P] Create `W/lib/mvd/mvdConfig.test.ts` (site project): `mvdKey()` answers `null` with the variable unset and with `''`, and the value with a key; `MVD_SCRIPT_SRC` is `https://mamaevireidev.com.br/conv.js`, `MVD_CID_PARAM` is `mvd_cid`, `MVD_CONVERSION_EVENT` is `cadastro`. Revert check: make `mvdKey()` return `''` for an empty value and see the empty case fail
- [x] T004 [P] Create `W/lib/mvd/isMvdCid.test.ts` and `W/lib/mvd/readMvdCidFromSearch.test.ts` with the tables of `contracts/convScript.md`: 16 letters and digits valid; 15 and 17 characters, `abc`, a space, `<`, an accent invalid; the address with the id once valid, twice `null`, with no id or only `code` and `returnUrl` `null`. Revert check: loosen the regex to `{1,}` (the 15 and 17 cases fail) and read the first of two occurrences (the twice case fails)
- [x] T005 Create `W/lib/mvd/mvdConfig.ts` exporting `MVD_SCRIPT_SRC`, `MVD_CID_PARAM`, `MVD_CONVERSION_EVENT` and `mvdKey()` reading `process.env.NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` inside the function (a literal reference, so Next inlines it), with `isPresent` from `W/lib/isPresent.ts` (depends on T003)
- [x] T006 [P] Create `W/lib/mvd/isMvdCid.ts` (`/^[A-Za-z0-9]{16}$/`) and `W/lib/mvd/readMvdCidFromSearch.ts` (`new URLSearchParams(search).getAll(MVD_CID_PARAM)`, one value and valid, else `null`) (depends on T004, T005)
- [x] T007 [P] Create `W/lib/mvd/keptMvdId.test.ts` (jsdom pragma): `hasKeptMvdId()` is true for a valid id in the cookie alone, in `localStorage` alone, false for an invalid value or neither, and falls back to the cookie when `localStorage` throws; `forgetKeptMvdId()` empties both and does not throw when `localStorage` throws. Revert check: read only the cookie (the `localStorage`-only case fails); remove only `localStorage` in `forgetKeptMvdId` (the cookie assertion fails)
- [x] T008 Create `W/lib/mvd/keptMvdId.ts`: `MVD_STORAGE_NAME = 'mvd_cid'` as its only knowledge of `conv.js`, `hasKeptMvdId()` and `forgetKeptMvdId()` per `contracts/convScript.md`, each storage access in its own `try`, one short comment saying the names are observed behaviour of an unpublished script (depends on T006, T007)
- [x] T009 [P] Add to `.env.example`, in the style of its neighbours, a comment (the key is public and baked into the build; empty turns the feature off; the real value is set in Vercel and needs a new build) and `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN=`
- [x] T010 [P] Add `mvd_conversion_sent: NoProperties` to `BrowserEventProperties` in `W/lib/analytics/eventProperties.ts` and its entry (`source: 'browser'`, the description of `contracts/mvdConversionSent.md`) to `W/lib/analytics/eventCatalog.ts`; `catalogCoverage.test.ts` is expected to fail on this event until T050 charts it

**Checkpoint**: foundation ready

---

## Phase 3: User Story 1 - The id of someone who arrives from the listing is kept (Priority: P1) 🎯 MVP

**Goal**: a page of the site, the ranking, a card, a group, the maintenance page or the game that opens
with a valid `mvd_cid` loads the plain tag so that `conv.js` keeps the id; `/play` carries the id
through its own redirects; nothing is added without a valid id.

**Independent Test**: with the key stubbed, render `MvdIdCapture` at `/?mvd_cid=AbCd1234EfGh5678` and
see the plain tag; at `/?mvd_cid=abc` and at `/` see none; call the entry page with the id and see
each redirect carry it.

### Tests for User Story 1 (write first, see them fail)

- [x] T011 [P] [US1] Create `W/lib/mvd/loadMvdScript.test.ts` (jsdom pragma) for the plain tag: one `script` in `document.head` with `src` `MVD_SCRIPT_SRC`, `async`, `data-k` the key and no `data-evento`; the same call twice adds one. Revert check: drop the key from `data-k` (attribute case fails); drop the own dedupe (the twice case fails)
- [x] T012 [P] [US1] Create `W/lib/mvd/appendMvdCid.test.ts`: `/play/login` gives `/play/login?mvd_cid=<id>`; `/play/username?returnUrl=%2Fplay%2Froster` keeps `returnUrl` and adds the id; a path that already has `mvd_cid` has it replaced; `/play/about#whats-new` keeps its hash. Revert check: build the address with string concatenation that drops the hash and the query cases fail
- [x] T013 [P] [US1] Create `W/game/server/mvd/mvdCidToCarry.test.ts` (server project): the valid id with the key set is answered; `undefined`, `abc`, 17 characters and an array (`['AbCd1234EfGh5678', 'ZzZz9999YyYy0000']`) answer `null`; the key unset answers `null` even for a valid id. Revert check: accept an array's first element (the array case fails); ignore the key (the key-unset case fails)
- [x] T014 [P] [US1] Create `W/components/mvdIdCapture/mvdIdCapture.test.tsx` (jsdom): with the key set and the address `/?mvd_cid=AbCd1234EfGh5678&utm_source=mvd`, one plain tag is added (no `data-evento`); with `/?mvd_cid=abc`, `/?mvd_cid=AbCd1234EfGh5678X`, the id twice, and `/`, no script is added; with the key unset and a valid id, nothing is added and `localStorage`, `document.cookie` and `URLSearchParams.prototype.get` are not read (spies, as `accountOriginCapture.test.tsx` does); an address with `code` and `returnUrl` is not touched. Revert check: load the tag on every visit (the no-id cases fail); drop the key check (the key-unset case fails)
- [x] T015 [P] [US1] Create `W/app/layout.test.tsx` (site project, with `vi.mock('next/font/google', ...)` and `vi.mock('next-themes', ...)` as needed, the `elementsOf` helper of `W/app/(site)/layout.test.tsx`): the root layout's tree holds an `MvdIdCapture` element. Revert check: remove the mount from `W/app/layout.tsx`
- [x] T016 [P] [US1] Extend `W/app/play/page.test.tsx` (game project): with the key stubbed and a valid `mvd_cid` in `searchParams`, each redirect carries it: no session `/play/login?mvd_cid=<id>`, closed game `/maintenance?mvd_cid=<id>`, no username `/play/username?mvd_cid=<id>` and with a `returnUrl` both values, a valid `returnUrl` its own address with the id, no career `/play/franchise?mvd_cid=<id>`, career `/play/dashboard?mvd_cid=<id>`; an invalid id, the id twice and the key unset leave every target as it was, byte for byte. Revert check: stop carrying on any one redirect (that row fails); carry an invalid id (the invalid case fails)

### Implementation for User Story 1

- [x] T017 [US1] Create `W/lib/mvd/types.ts` with `MvdScriptOptions` (`key: string`) and `W/lib/mvd/loadMvdScript.ts` for the plain tag only: look for a script with the same `src` and no `data-evento` in the document and return, else create the element with `src`, `async = true` and `data-k`, append it to `document.head` (depends on T005, T011)
- [x] T018 [P] [US1] Create `W/lib/mvd/appendMvdCid.ts` per `contracts/gameEntryRedirects.md`: resolve against a fixed base, `searchParams.set(MVD_CID_PARAM, cid)`, return `pathname + search + hash` (depends on T012)
- [x] T019 [P] [US1] Create `W/game/server/mvd/mvdCidToCarry.ts` (`async`, key set and `isMvdCid` on a single string, else `null`; the `Sec-GPC` check is added in T046) (depends on T006, T013)
- [x] T020 [US1] Create `W/components/mvdIdCapture/mvdIdCapture.tsx`: client component, one `useEffect` with `[]`, `mvdKey() === null` returns, `readMvdCidFromSearch(window.location.search) === null` returns, else `loadMvdScript({ key })`; renders `null` (depends on T014, T017)
- [x] T021 [US1] Mount `<MvdIdCapture />` once in `W/app/layout.tsx`, inside `<body>` before `ThemeProvider` (depends on T015, T020)
- [x] T022 [US1] Edit `W/app/play/page.tsx`: type `searchParams` as `{ returnUrl?, mvd_cid? }`, `const cid = await mvdCidToCarry(params?.mvd_cid)`, and send every `redirect` target through one local `go(path)` that appends the id when `cid !== null`; keep the order of the checks and the targets as they are (depends on T016, T018, T019)
- [x] T023 [US1] Run `yarn workspace @endzone/website run test lib/mvd components/mvdIdCapture app/layout.test.tsx app/play/page.test.tsx game/server/mvd/mvdCidToCarry.test.ts` and see all green; the tests of T011 to T016 must each have been seen red first

**Checkpoint**: the id is kept on every area, and `/play` no longer drops it

---

## Phase 4: User Story 2 - A new game account from that person is reported as `cadastro` (Priority: P1)

**Goal**: for a player whose account was counted as new in the last 24 hours and who has a kept id,
the first game page rendered loads the conversion tag, even when the plain tag already ran; on `load`
the kept id is removed and `mvd_conversion_sent` is sent; nothing is sent for an older account or with
no kept id.

**Independent Test**: render `MvdConversion` with a kept id and the plain tag already in the document
and see the tag with `data-evento="cadastro"`; fire `load` and see the id gone and the event sent
once; render `PlayerGameShell` with a due and a not-due player.

### Tests for User Story 2 (write first, see them fail)

- [x] T024 [P] [US2] Create `W/game/server/mvd/newAccountWindow.test.ts` (server project): an account counted a minute ago, 23 hours ago and one second inside the window is in it; exactly 24 hours, 25 hours and two days are out; a `signupCountedAt` one second in the future is in. Revert check: set the window to 25 hours (the 24-hour-edge case fails); compare with `<=`; reject a negative age (the future case fails)
- [x] T025 [P] [US2] Extend `W/game/server/session/verifyPlayer.test.ts` (server project): the request that first counts a new account returns a `signupCountedAt` inside the window (the FR-007 case, so a first page that comes straight from the confirmation link is covered); an account counted earlier returns its stored date, not `now`; the existing deep-equality expectation of the verified player gains `signupCountedAt: expect.any(Date)`. Revert check: return `null` or leave the field out (both new cases fail)
- [x] T026 [P] [US2] Create `W/game/server/mvd/isMvdConversionDue.test.ts` (server project): key set and an account counted a minute ago is due; key unset is not; an account counted two days ago is not. Revert check: ignore the key (key-unset case fails); ignore the window (the two-day case fails)
- [x] T027 [P] [US2] Extend `W/lib/mvd/loadMvdScript.test.ts` for the conversion tag: with `event: 'cadastro'` the script has `data-evento="cadastro"` and no `data-valor`; it is added when the plain tag is already in the document (FR-006); a second identical conversion call adds nothing; `onLoad` runs after a dispatched `load` event and not after `error`. Revert check: let the plain tag block the conversion (first case fails); add the conversion without `data-evento` (attribute case fails); call `onLoad` on `error`
- [x] T028 [P] [US2] Create `W/game/components/mvdConversion/mvdConversion.test.tsx` (jsdom, `trackEvent` mocked): with the key and a valid id in the cookie, then in `localStorage` alone, the conversion tag is added; with no kept id and no id in the address, nothing is added and the kept-id places are read once, not written; with the id in the address and none kept, the tag is added; with the key unset, nothing; the plain tag already present does not stop it; before `load` the kept id is still there and no event was sent; after `load` the cookie and `localStorage` entry are gone and `trackEvent` was called once with `'mvd_conversion_sent'`; after `error` the id stays and no event is sent; rendering inside `<StrictMode>` adds one tag; mounting again after `load` adds none (US2 scenario 6). Revert check: load with no id; remove the id before `load`; send the event on `error` or twice; drop the own dedupe
- [x] T029 [P] [US2] Extend `W/game/components/playerGameShell/playerGameShell.test.tsx` (mock `@game/server/mvd/isMvdConversionDue` and `@game/components/mvdConversion/mvdConversion`): the shell's children hold `MvdConversion` when the player is due, and not when not due or when `verifyPlayer` answers `null` (then `isMvdConversionDue` is not called). Revert check: mount it always (the not-due and signed-out cases fail)

### Implementation for User Story 2

- [x] T030 [US2] Extend `W/lib/mvd/types.ts` (`event?: typeof MVD_CONVERSION_EVENT`, `onLoad?: () => void`) and `W/lib/mvd/loadMvdScript.ts`: the dedupe looks at `src` plus the presence of `data-evento`; with `event` set add `data-evento`; with `onLoad` add a `load` listener with `{ once: true }`; no `error` listener, no retry (depends on T027)
- [x] T031 [P] [US2] Create `W/game/server/mvd/newAccountWindow.ts`: `MVD_CONVERSION_WINDOW_MS = 24 * 60 * 60 * 1000` and `isWithinNewAccountWindow(signupCountedAt, now = new Date())` as `now.getTime() - signupCountedAt.getTime() < MVD_CONVERSION_WINDOW_MS`, one comment on why a negative age counts as inside (database and server clocks) (depends on T024)
- [x] T032 [US2] Add `signupCountedAt: Date` to `VerifiedPlayer` in `W/game/server/session/types.ts` and fill it in `W/game/server/session/verifyPlayer.ts` with `row.signupCountedAt ?? new Date()` in the object it already builds, without a new query and without touching the `countNewAccount` branch (depends on T025)
- [x] T033 [US2] Run `yarn typecheck` and `yarn workspace @endzone/website run test game/server game/components` and fix only the fixtures and expectations broken by the new field (typed player literals, deep-equality expectations of a verified player); no behaviour change in any other test
- [x] T034 [P] [US2] Create `W/game/server/mvd/isMvdConversionDue.ts` (`async`, `mvdKey() !== null` and `isWithinNewAccountWindow(player.signupCountedAt)`; the `Sec-GPC` check is added in T046) (depends on T026, T031, T032)
- [x] T035 [US2] Create `W/game/components/mvdConversion/mvdConversion.tsx`: client component, one `useEffect` with `[]`; no key returns; no `hasKeptMvdId()` and `readMvdCidFromSearch(window.location.search) === null` returns; else `loadMvdScript({ key, event: MVD_CONVERSION_EVENT, onLoad })` where `onLoad` calls `forgetKeptMvdId()` then `trackEvent('mvd_conversion_sent')`; renders `null` (depends on T008, T010, T028, T030)
- [x] T036 [US2] Edit `W/game/components/playerGameShell/playerGameShell.tsx`: `const conversionDue = player !== null && (await isMvdConversionDue(player))` and render `{conversionDue && <MvdConversion />}` after `GameShell`, leaving `AccountOriginCapture` and `GameShell` as they are (depends on T029, T034, T035)
- [x] T037 [US2] Run `yarn workspace @endzone/website run test lib/mvd game/components/mvdConversion game/components/playerGameShell game/server/mvd game/server/session/verifyPlayer.test.ts` and see all green

**Checkpoint**: a new account with a kept id reports `cadastro` once, from its first game page

---

## Phase 5: User Story 3 - Everyone else, and everyone who opted out, is left alone (Priority: P2)

**Goal**: Global Privacy Control (browser and `Sec-GPC`) loads nothing, carries nothing and removes a
kept id; a blocked script changes nothing for the player; the privacy policy tells the new recipient
and the date moves. The key-unset behaviour is already built in US1 and US2 and is proved here by the
sweep test.

**Independent Test**: set `navigator.globalPrivacyControl = true`, open a page with a valid id and
see no tag and a kept id removed; send `Sec-GPC: 1` to the entry and see no id in the redirect.

### Tests for User Story 3 (write first, see them fail)

- [x] T038 [P] [US3] Create `W/lib/mvd/isGlobalPrivacyControlOn.test.ts` (jsdom pragma): true only for `navigator.globalPrivacyControl === true`; false for `undefined`, `false` and the string `'true'`. Revert check: use a truthy test (the string case fails)
- [x] T039 [P] [US3] Extend `W/components/mvdIdCapture/mvdIdCapture.test.tsx` and `W/game/components/mvdConversion/mvdConversion.test.tsx`: with GPC on and the key set, a page with a valid id adds no tag, and an id kept before (cookie and `localStorage`) is removed; with GPC on and no key, nothing is removed. Revert check: drop the GPC guard (the tag is added and the id stays)
- [x] T040 [P] [US3] Extend `W/game/server/mvd/mvdCidToCarry.test.ts` and `W/game/server/mvd/isMvdConversionDue.test.ts` with `vi.mock('next/headers', ...)` returning a `get('sec-gpc')`: `'1'` answers `null` and `false` even for a valid id and a due account; no header or `'0'` leaves the earlier answers. Revert check: ignore the header (both fail)
- [x] T041 [P] [US3] Extend `W/app/play/page.test.tsx` (add the `next/headers` mock): with `Sec-GPC: 1` and a valid id, each redirect is today's target with no `mvd_cid`. Revert check: ignore the header in `mvdCidToCarry`
- [x] T042 [P] [US3] Extend `W/lib/mvd/loadMvdScript.test.ts` and `W/game/components/mvdConversion/mvdConversion.test.tsx` with a blocked script: the script element gets an `error` event; nothing throws, no second tag is added, no `trackEvent` call, the kept id is still there, and advancing fake timers adds nothing (FR-011). Revert check: add a retry on `error` (second tag appears) or send the event on `error`
- [x] T043 [P] [US3] Create `W/components/privacyPolicy/privacySectionsMvd.test.ts` from `contracts/privacyPolicy.md`: the item of "O que guardamos" starting `Quem chega pelo mamãe virei dev` (with `30 dias` and the database), the item of "Para que usamos" starting `Avisar o mamãe virei dev`, the "Com quem compartilhamos" paragraph naming `mamãe virei dev` and `Global Privacy Control`, the item of "Por quanto tempo" starting `Número do clique do mamãe virei dev`, and `PRIVACY_UPDATED_AT` equal to `'8 de dezembro de 2026'`. Revert check: remove the paragraph or leave the old date

### Implementation for User Story 3

- [x] T044 [P] [US3] Create `W/lib/mvd/isGlobalPrivacyControlOn.ts` (`(navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true`) (depends on T038)
- [x] T045 [US3] Add the guard after the key check in `W/components/mvdIdCapture/mvdIdCapture.tsx` and `W/game/components/mvdConversion/mvdConversion.tsx`: GPC on calls `forgetKeptMvdId()` and returns (depends on T039, T044)
- [x] T046 [US3] Read `(await headers()).get('sec-gpc') === '1'` in `W/game/server/mvd/mvdCidToCarry.ts` and `W/game/server/mvd/isMvdConversionDue.ts` after the key check, answering `null` and `false` (depends on T040, T041)
- [x] T047 [US3] Edit `W/components/privacyPolicy/privacySections.ts`: the three items, the new item and sentence of "Com quem compartilhamos" and `PRIVACY_UPDATED_AT = '8 de dezembro de 2026'` with the wording of `contracts/privacyPolicy.md`, not rewording anything else. The wording is **PENDING OWNER**: say so in the pull request (depends on T043)
- [x] T048 [US3] Run `yarn workspace @endzone/website run test lib/mvd components/mvdIdCapture game/components/mvdConversion game/server/mvd app/play/page.test.tsx components/privacyPolicy` and see all green

**Checkpoint**: nobody who did not come from mamãe virei dev, or who opted out, triggers anything outward

---

## Phase 6: User Story 4 - The owner can reconcile the conversions with Hermes (Priority: P3)

**Goal**: `mvd_conversion_sent` is on the acquisition dashboard next to `account_created`.

**Independent Test**: the dashboard declares the chart with both series, and the catalog test is green.

### Tests for User Story 4 (write first, see them fail)

- [x] T049 [P] [US4] Extend `W/lib/analytics/dashboards/acquisitionDashboard.test.ts`: a chart `mvd_conversions_sent` exists, directly after `accounts_created_by_method`, with series `account_created` and `mvd_conversion_sent`, both `total`; the season-card charts are still the last three in order. Revert check: remove the chart (and see `catalogCoverage.test.ts` fail on the uncharted event too)

### Implementation for User Story 4

- [x] T050 [US4] Add the `mvd_conversions_sent` `trendsChart` of `contracts/mvdConversionSent.md` to `W/lib/analytics/dashboards/acquisitionDashboard.ts`, right after `accounts_created_by_method` (depends on T049, T010)
- [x] T051 [US4] Run `yarn workspace @endzone/website run test lib/analytics/dashboards/existingDashboards.test.ts -u`, then read `git diff W/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap`: the only change must be the new chart inside the `'acquisition'` entry; the engagement and retention entries must not change. Then run `yarn workspace @endzone/website run test lib/analytics` and see `catalogCoverage.test.ts` and `noRawCapture.test.ts` green (depends on T050)

**Checkpoint**: all four stories work

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: prove every test, run the full gates and walk the scenarios in the browser

- [x] T052 Revert check: for every row of `quickstart.md` section 2, remove the behaviour, run its test, see it fail with the symptom, restore the code and see it pass; run any script in its own process group and afterwards kill any `node (vitest` whose PPID is 1; record the failing test names for the pull request
- [x] T053 Full gates with `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` unset: `yarn workspace @endzone/website run test`, then `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; all must pass (SC-004)
- [x] T054 Scope check: `git diff --stat` against `main` lists only the files of `plan.md`'s scope map; no comment narrates the change or cites an FR or task; no file is over its size limit; no `index` or barrel
- [x] T055 Measurement (constitution VI): confirm the event is in `eventProperties.ts` and `eventCatalog.ts`, sent only with `trackEvent`, covered by `mvdConversion.test.tsx`, charted on the acquisition dashboard; note in the pull request that `/finish-issue` runs `/sync-dashboards` after the merge
- [x] T056 Run `quickstart.md` section 3 in the Orca browser against `http://localhost:3000` (the owner restarts the dev server with the test key first); record pass or fail with the network panel's evidence for each scenario, and mark any scenario that cannot run (a provider's local credentials, Global Privacy Control in this browser) as not run with the reason
- [x] T058 Review finding: a signed-in new account opening an address with `mvd_cid` after the conversion sent it again (FR-010). `rememberMvdConversionSent` after the conversion, `wasMvdConversionSent` before loading the tag; two tests in `mvdConversion.test.tsx`, revert-checked
- [ ] T057 Fill the pull request body from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations: none), titled `RED-149: Avisar ao mamãe virei dev os cadastros que vieram da ficha do Redzone Boss`, and list there the owner steps of `quickstart.md` section 4 (approve the policy wording, set `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` in Vercel and publish again, check Hermes), the Q1 to Q3 decisions of `plan.md`, and the `yarn ci:local` result on the pushed head

---

## Dependencies & Execution Order

- Setup, then Foundational, then the stories. US1 and US2 are both P1 and touch different files except
  `W/lib/mvd/loadMvdScript.ts` and its test, so do US1 first, then US2 (T030 and T027 extend T017 and
  T011). US3 follows US1 and US2 because it adds guards to what they built. US4 needs T010 and can run
  in parallel with US3 after Foundational.
- Within a story: tests first and seen failing, then implementation, then the story's test run.
- T033 is the only place existing tests may change, and only for the new `signupCountedAt` field.

## Parallel example: User Story 1 tests

```text
T011 W/lib/mvd/loadMvdScript.test.ts
T012 W/lib/mvd/appendMvdCid.test.ts
T013 W/game/server/mvd/mvdCidToCarry.test.ts
T014 W/components/mvdIdCapture/mvdIdCapture.test.tsx
T015 W/app/layout.test.tsx
T016 W/app/play/page.test.tsx
```

## Implementation strategy

1. MVP is US1 plus US2 (both P1): the id is kept and the sign-up reported. Stop after T037 and check
   scenarios 1 to 3 and 7 of the quickstart.
2. US3 adds the privacy guards and the policy; the key stays unset in the real environment until the
   owner approves the wording, so merging early does nothing outward.
3. US4 adds the chart; polish proves every test fails without its behaviour.
