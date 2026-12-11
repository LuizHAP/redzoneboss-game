# Implementation Plan: Playable Demo Match With No Sign-up (1 Quarter Against the AI)

**Branch**: `lpansarini/red-143-partida-demo-jogavel-sem-cadastro-1` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/143-demo-match/spec.md` (its Clarifications of
2026-12-04 and 2026-12-05 were decided unattended and await the owner's confirmation)

## Summary

A public page, `/demo`, opens the live game between Kansas City (the visitor's team, at home) and
Philadelphia (the AI) with no login, no team choice and no database. The browser holds the game;
each snap is a stateless server step that takes the situation the browser sends, plays one snap with
the private engine and sends back the play and the new situation. The quarter ends when the first
quarter's clock runs out. The final shows the score and the invite "Criar conta para continuar"
(`/play/signup?utm_source=demo`) with a secondary "Jogar de novo". The page sits behind a new `demo`
feature flag, is limited per address, and sends three browser events charted on the retention funnel
dashboard.

Technical approach (details in `research.md`):

- **A snap with no database**: `DemoGameFacade` extends `BackgroundGameSimulationFacade` over an
  inert database (every use throws) and always plays with `worker.sink` set, so every write is
  buffered and dropped. Five facade members go from `private` to `protected`; the demo's logic lives
  in new files in `packages/league/src/services/demoGame/` (R1).
- **One quarter**: an optional `worker.regulationQuarters` (default 4), set to 1 only by the demo
  facade, read by the five places that hard-code the fourth quarter. A tied quarter ends tied, with
  no overtime (R2).
- **The browser holds the state**: a client registry of demo games (the `watchedGames.ts` precedent)
  switches the four seam files (`openingKickoff.ts`, `requestSnap.ts`, `finishLiveGame.ts`,
  `readLiveGame.ts`) to four server actions. The adapter skips the play-session notes (R11, R12).
- **Teams**: a tools command writes `demoTeams.json` and `demoRosters.json` from the migrations on
  PGlite, with the city-only names; both are read on the server only (R9, R10).
- **Abuse**: the `demo` flag with admin bypass; per-address limits on starts and snaps, kept in
  memory per instance; a cap per demo from the situation; a bounded schema for the situation the
  browser sends. The snap budget comes from a measured quarter (R4 to R8, R19).
- **The end**: a `demo` prop on `LiveGameBroadcast` replaces the final's button with the invite; one
  guard in `executePlayAsync.ts` stops the browser from opening a second quarter on a game the
  server completed (R13).
- **Measurement**: `trackEvent` gains a demo mode that drops every event but `$pageview` and
  `demo_*`; three events and two charts (R15, R16).

## Technical Context

**Language/Version**: TypeScript 5, React 19.2, Next.js 16.4 App Router (Server Components, Server
Actions, `cacheComponents`), Node 24 (the repository's `engines`)

**Primary Dependencies**: `@endzone/engine` (private, server only), Zod, Tailwind CSS, `posthog-js`
through `trackEvent`, Vitest and Testing Library, PGlite for the server and tools tests. No new
package.

**Storage**: none for a demo. One data-only migration adds the `demo` row to `feature_flags`; two
committed JSON files hold the teams and the rosters.

**Testing**: Vitest. `@endzone/league`: the quarter rule, the demo facade (no database), the end of
the quarter, the measured quarter length. `@endzone/tools`: the flag migration and the demo teams
command on PGlite. `@endzone/website` `server` project: the four actions on PGlite (no row written),
the limits, the gate. `game` project (jsdom, fake timers, mocked `trackEvent`): the client adapter,
the seam files, the demo screen on the real live game, the invite. `site` project: the page, the
layout, the proxy matcher, `trackEvent`'s demo mode, the catalog and the dashboard. Manual check in
the Orca browser (`quickstart.md` 3).

**Target Platform**: desktop and phone browsers (1440 desktop, 360 to 390 px phones), light and
dark; the site on Vercel

**Project Type**: web application in a Yarn monorepo (`packages/website`, `packages/league`,
`packages/tools`, `packages/shared`)

**Performance Goals**: a demo snap answers as the live game's does (the engine step is the same, no
database round trip); a quarter plays in about 1 to 2 minutes at the default speed (owner's
decision of 2026-12-10, SC-005); the "rest of the
quarter" step runs at most the cap in one request

**Constraints**: nothing is written to the database and no game data is read; the engine never
reaches the browser; the live game's logic does not change for real games; style guide limits
(components 200, services 150, hooks 100, utils 100, types 150, tests 300 lines); comments only for
a non-obvious why; never start the site's dev server

**Scale/Scope**: a public page shared on itch.io, Show HN and Product Hunt; a demo is about 45
snaps; limits of 10 starts and a snap budget an hour per address (R6, R19)

### Points the brief asked the plan to settle

| Point                                   | Settled                                                                                                               |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| How a snap runs with no database handle | inert database plus a sink that is never flushed, in a subclass (R1)                                                  |
| The one-quarter end rule                | `worker.regulationQuarters`, tied quarter ends tied (R2)                                                              |
| The seed                                | the game id is the seed; `startDemo` draws `demo-<uuid>` on the server (R3)                                           |
| What the browser may send               | a bounded `demoSituationSchema`, quarter 1 only (R4)                                                                  |
| Where starts are counted                | the first step, `startDemo`, before any engine runs (R5)                                                              |
| Limits and their numbers                | in-memory per instance; 10 starts, 600 snaps an hour, cap 120 a demo, confirmed by a measured quarter (R6, R19)       |
| The flag                                | data-only migration, own cached read, admin bypass only when closed (R8)                                              |
| Teams and rosters                       | tools command `yarn db:demo-match`, two JSON files, city-only names (R9)                                              |
| Keeping the engine out of the browser   | `server-only` modules, `'use server'` actions, an import-scan test, `yarn ci:local`'s build (R10)                     |
| The client seam                         | a registry marks a game as demo; four seam files branch; adapters in `game/lib/demoGame/` (R11)                       |
| `readLiveGame` for a demo               | answered from the registry (R12)                                                                                      |
| The end of the demo on screen           | `demo.finalActions` replaces the final's button; one guard in `executePlayAsync.ts` (R13)                             |
| Silencing the live screen's events      | demo mode in `trackEvent`: only `$pageview` and `demo_*` pass (R15)                                                   |
| Layout and public page                  | a copy of the ranking layout without the session reads (R17)                                                          |
| Design artboards                        | not drawn; the plan follows the live screen; the owner draws them before the browser check (tasks T072 and T073, R21) |

### Decisions to confirm (none blocks the build)

1. **FR-012's "nothing else in the live screen's logic changes" and one guard.** The browser opens
   a second quarter when the clock reads 0 in a quarter below the fourth (`executePlayAsync.ts`
   lines 317 to 320); a real game never completes before the fourth, a demo does. The plan adds
   `&& phase !== 'game_over'` to that condition, with a test. Proposed default: as planned (spec
   amendment PENDING OWNER; the plan does not edit the spec).
2. **Real athlete names on a public page.** The spec asks for the real rosters. The season card
   (spec 133) and the fictional league (spec 057) avoid real marks; this page shows real players'
   names with the teams' city-only names, a made-up stadium and no logo. Proposed default: as the
   spec says; the tools command can be pointed at the fictional league later with no change to the
   page.
3. **A mid-demo refusal shows in the live game's retry banner.** A limit or a closed flag in the
   middle of a demo reaches the player through `PlayErrorBanner` with the Portuguese message
   ("The game is paused" and "Try again" stay in English). Proposed default: as planned, until the
   artboards decide otherwise.
4. **`/demo?utm_source=...` on shared links.** The funnel breaks down by `$session_entry_utm_source`,
   which is the first page of the visit. The links posted on itch.io, Show HN and Product Hunt
   should end in `?utm_source=itch` (or `hn`, `ph`); `/play/signup?utm_source=demo` only tells the
   sign-up page where the person came from. Proposed default: note it in `quickstart.md` section 4.
5. **The spec's Clarifications** were decided unattended and still read "owner to confirm"; the plan
   builds them as written.

## Constitution Check

_Checked before research and again after the design: passes, with the deviations recorded in
Complexity Tracking._

- **I. Spec-Driven from Linear**: pass. The work comes from RED-143 with the issue verbatim in the
  spec. Every file below maps to an FR. The two wording points (Decisions 1 and 2) are reported, not
  changed in the spec. No team picker, no run or pass picker, no home link: all out of scope.
- **II. Tested Rules (NON-NEGOTIABLE)**: pass. The quarter rule, the demo facade, the limits and the
  gate are rules and each has its test, written first and seen failing. Statistical outputs are
  asserted as bands: the quarter's snap count over a seeded sample (R19), never an exact score.
  Tests assert what the visitor sees (the screen, the invite, the message) and what is persisted
  (row counts before and after on PGlite). `quickstart.md` 2 lists the revert check per behaviour;
  the results go in `tasks.md` Evidence. The full suites of league, website, tools, database and
  shared run before the commit.
- **III. Code Organization**: pass with recorded deviations. New units are camelCase folders with
  their main file named after them, types in `types.ts`, no `index`, no barrel; components under
  200 lines, hooks under 100, services under 150. Three files already over their limit gain a few
  lines (Complexity Tracking). Comments only for a non-obvious why.
- **IV. Server-Authoritative, Deterministic Simulation**: pass. The server decides every play with
  the seeded engine; a snap answered twice for the same state gives the same play (R3). The client
  makes no play up: a refused or failed step pauses with the retry banner. The browser holds the
  situation, which is the spec's choice; a forged situation changes only the forger's own demo and
  the bounds of R4 and the limits of R6 hold the cost.
- **V. Isolated Environments and Versioned Data**: pass. One new migration, newer than main's newest
  (`20261201022435_friends_leagues.sql` today), data only, written like
  `20261025120000_auth_provider_flags.sql`; no applied migration is edited. The demo reads and
  writes no table. Manual checks run on the local Supabase only.
- **VI. Measured Features**: pass with a recorded deviation. The three events are in the catalog,
  typed, sent only through `trackEvent`, carry no email and no account id, and are charted on
  "Redzone · Funil de retenção". The events stay browser events because the visitor has no account
  (spec Measurement). `/sync-dashboards` runs after the merge.

## Project Structure

### Documentation (this feature)

```text
specs/143-demo-match/
├── spec.md
├── plan.md                    # this file
├── research.md                # R1 to R23
├── data-model.md              # demo game, situation bounds, teams files, flag row, limit counters
├── quickstart.md              # automated, revert check, Orca browser, after the merge
├── contracts/
│   ├── demoActions.md         # startDemo, demoKickoff, demoSnap, demoFinish: input, output, errors
│   ├── demoClientSeam.md      # registry, adapters, the four seam files, readLiveGame
│   ├── demoPage.md            # /demo, layout, the demo prop, the final's slot, the signup address
│   ├── demoTeamsFiles.md      # the tools command and the two JSON files
│   ├── events.md              # the three events, demo mode, two charts
│   └── copy.md                # every new string
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

`W/` stands for `packages/website/`, `G/` for `packages/website/game/`, `L/` for
`packages/league/src/services/`, `T/` for `packages/tools/src/`.

```text
supabase/migrations/<ts>_demo_feature_flag.sql                  # new, data only (FR-003)
T/db/demoFeatureFlagMigration.test.ts                           # new

L/backgroundGameSimulation/regulationQuarters.ts                # new: regulationQuartersOf (FR-006)
L/backgroundGameSimulation/regulationQuarters.test.ts           # new
L/backgroundGameSimulation/types.ts                             # regulationQuarters? on the worker
L/backgroundGameSimulation/overtimePeriods.ts, .test.ts         # endsGameOrPeriod, playsAnotherOvertime read it
L/backgroundGameSimulation/backgroundGameSimulationFacade.ts    # 4 reads of the rule; 5 members protected
L/demoGame/types.ts                                             # new: DemoKickoffInput, DemoSnapInput, answers
L/demoGame/demoGameLimits.ts                                    # new: DEMO_MAX_SNAPS, DEMO_QUARTER_SNAPS_P99
L/demoGame/demoSituationSchema.ts, .test.ts                     # new: the bounds of what the browser sends (FR-020)
L/demoGame/demoRostersSchema.ts, .test.ts                       # new: strict shape of LiveRosters (FR-005)
L/demoGame/inertDatabase.ts, .test.ts                           # new: a database whose every use throws
L/demoGame/openDemoWorker.ts                                    # new: worker from id, rosters, situation, sink
L/demoGame/initialDemoSituation.ts                              # new: the situation before the kickoff
L/demoGame/demoGameFacade.ts                                    # new: playOpeningKickoff, playOneSnap, finishQuarter
L/demoGame/demoGameFacade.test.ts                               # new: whole quarter, no database, same snap same play
L/demoGame/demoQuarterEnd.test.ts                               # new: clock end, touchdown plus try, tie, four-quarter game
L/demoGame/demoQuarterLength.test.ts                            # new: snaps per quarter over a seeded sample (R19)
L/demoGame/buildDemoRosters.ts, .test.ts                        # new: LiveRosters of two teams from a database

T/db/demoMatch/exportDemoMatch.ts                               # new: the command (yarn db:demo-match)
T/db/demoMatch/buildDemoMatch.ts, .test.ts                      # new: teams and rosters on PGlite, no real mark
package.json, packages/tools/package.json                       # db:demo-match script
.prettierignore                                                 # the two generated JSON files

G/server/demo/data/demoTeams.json, demoRosters.json             # generated, committed (FR-005)
G/server/demo/demoTeamsData.ts                                  # new: server-only read of the teams file
G/server/demo/demoFacade.ts                                     # new: server-only, the facade and the parsed rosters
G/server/demo/demoGate.ts, .test.ts                             # new: flag open, or an admin (FR-003)
G/server/demo/demoLimits.ts, .test.ts                           # new: starts, snaps, in memory (FR-018, FR-021)
G/server/demo/demoClientAddress.ts                              # new: the request's address
G/server/demo/demoMessages.ts                                   # new: the Portuguese refusals (FR-016)
G/server/demo/demoServerOnly.test.ts                            # new: the engine stays on the server (R10)
G/server/demo/demoRosters.test.ts                               # new: the committed files match the shape rostersOf writes (FR-005)
G/server/actions/demo/demoAction.ts, .test.ts                   # new: gate, parse, errors, timing line
G/server/actions/demo/startDemo.ts, demoKickoff.ts, demoSnap.ts, demoFinish.ts   # new (FR-009)
G/server/actions/demo/demoActions.test.ts                       # new: whole quarter, no row, limits
G/server/actions/demo/demoGuidedGame.test.ts                    # new: an account after the demo is due (FR-017)
G/server/testing/testDemoFlag.ts, serverTestSetup.ts            # the demo flag for server tests
W/lib/demoAvailability.ts, .test.ts                             # new: the flag's cached read (FR-003)
W/admin/server/actions/setFeatureFlag.ts, setFeatureFlag.test.ts   # forgets the demo answer too
W/admin/lib/flagLabels.ts, flagLabels.test.ts                   # the demo flag's Portuguese label

G/lib/demoGame/types.ts, demoGames.ts, demoGames.test.ts        # new: the registry (FR-012)
G/lib/demoGame/askDemoKickoff.ts, askDemoSnap.ts, askDemoFinish.ts, readDemoGame.ts, savedPlaysOf.ts (+ tests)
G/lib/demoGame/demoEvents.ts, demoEvents.test.ts                # new: the three sends (FR-022)
G/lib/gamePlay/openingKickoff.ts, requestSnap.ts, finishLiveGame.ts, readLiveGame.ts (+ tests)   # the seam
G/lib/gamePlay/executePlayAsync.ts, executePlayAsync.test.ts    # one guard (R13)
G/navigation/gamePaths.ts                                       # demo and demoSignup addresses

G/components/liveGameUi/types.ts, liveGameBroadcast.tsx, broadcastOverlays/broadcastOverlays.tsx,
  gameFinalModal/gameFinalModal.tsx (+ tests)                   # demo.finalActions (FR-013, FR-014)
G/components/demoHeader/demoHeader.tsx                          # new: wordmark (FR-002)
G/screens/demoScreen/demoScreen.tsx, types.ts, demoScreen.test.tsx   # new (FR-001, FR-012, FR-013)
G/screens/demoScreen/components/demoBanner/demoBanner.tsx       # new: the label and the note (FR-016)
G/screens/demoScreen/components/demoNotice/demoNotice.tsx       # new: refused start (FR-018)
G/screens/demoScreen/components/demoInvite/demoInvite.tsx       # new: the invite (FR-014, FR-015)
G/hooks/useDemoStart/useDemoStart.ts, .test.ts                  # new: startDemo on mount, demo_started

W/app/demo/layout.tsx, layout.test.tsx                          # new: public layout (FR-002)
W/app/demo/page.tsx, page.test.tsx                              # new: gate, metadata, DemoScreen (FR-001, FR-003, FR-004)
W/proxy.test.ts                                                 # /demo is outside the matcher

W/lib/analytics/demoMode.ts, demoMode.test.ts, trackEvent.ts, trackEvent.test.ts   # demo mode (FR-023)
W/lib/analytics/eventProperties.ts, eventCatalog.ts             # three events (FR-024)
W/lib/analytics/dashboards/retentionFunnelDashboard.ts, .test.ts   # two charts (FR-024)
CLAUDE.md                                                       # the demo flag and yarn db:demo-match
```

**Structure Decision**: the existing monorepo layout. The engine step lives in the league package
next to the facade it extends (`L/demoGame/`); the server-only pieces and the actions live under
`G/server/demo/` and `G/server/actions/demo/` like the live game's; the browser adapter in
`G/lib/demoGame/` like `G/lib/gamePlay/`; the page's screen in `G/screens/demoScreen/` and the route
in `W/app/demo/`.

### Untouched on purpose

The engine package; `playSnap`, `kickoff`, `finishGame`, `readLiveState` and `playerAction`; the
game flag and `gameAvailability.ts`; `proxy.ts`; `useGameEngine.ts`, `useLiveGameBroadcast.ts` and
the guided game's code; `app/play/`; `lib/rateLimit.ts`; `existingDashboards.test.ts` and its
snapshot; the live screen's text (English) and every other screen; the site's home, header and
sitemap (FR-004).

## Prototype deviations (board to build)

No board exists yet (spec Design source). The build takes the live screen as it renders today, the
ranking layout's shell and the live game's existing tokens, and the owner draws the four artboards
before the browser check. The list below fills in from the check:

| Board element                             | Build | Why |
| ----------------------------------------- | ----- | --- |
| (to be filled from the artboards in T073) |       |     |

## Risks

- **Real athlete names, public page**: Decision 2. A change to the fictional league later is a
  re-run of the tools command with other data.
- **The limit is a brake, not a wall**: per instance, in memory, on Vercel. A scripted visitor
  spread across instances passes it; the cost is CPU only and the flag closes the page (spec
  Assumptions).
- **Forged situation**: bounded by `demoSituationSchema`, harmless to anyone else. The per-demo cap
  reads `situation.playCount`, which the browser sends, so the IP budget is the bound that holds.
- **`cacheComponents`**: the page reads the flag and the session at request time. It follows the
  ranking layout (a `Suspense` around the children); a build error here is fixed in the page, not
  by a segment config. `yarn ci:local` runs the build.
- **A facade this large**: five `private` to `protected` edits and four reads of the rule touch a
  1708-line file that every game uses. The existing league suites (seeded live game, snapshots) are
  the net; they must stay green with no snapshot change.
- **Server Actions run one at a time**: a slow `startDemo` delays the first step by its round
  trip; accepted, it answers with no database.
- **Funnel on a small sample**: the charts read as a direction (spec Measurement).
- **Copy and artboards**: the Portuguese text is a draft until the boards fix it (`contracts/copy.md`).

## Complexity Tracking

| Violation                                                                                                                           | Why Needed                                                                                                                                                 | Simpler Alternative Rejected Because                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backgroundGameSimulationFacade.ts` (1708 lines, its documented deviation) gains about 8 changed lines and five `protected` members | the demo snap is the live snap (`playLivePlay`, the kickoff, the views) and must stay in step with it; the quarter rule is read in the facade's own checks | a copy of the snap would drift from the live game; a public method would put the demo's orchestration in the facade; splitting the facade is outside the issue (constitution I) |
| `executePlayAsync.ts` (406 lines, over its limit) gains one condition                                                               | the browser opens quarter 2 on a completed demo (R13)                                                                                                      | a server answer that lies about the quarter breaks the final's line score; a demo-only branch in the engine hook is larger                                                      |
| `gameFinalModal.tsx`, `broadcastOverlays.tsx`, `liveGameBroadcast.tsx` gain one optional prop each                                  | the invite replaces the final's button; `spectator` also hides Sim to End, which the demo keeps                                                            | a second final modal duplicates the score and the stats; reusing `spectator` loses a decision the demo offers (FR-007)                                                          |
| Browser-sent funnel events (constitution VI says the server sends funnel and outcome events)                                        | the visitor has no account: `captureServerEvent` needs a signed-in person                                                                                  | an anonymous server event needs a new identity scheme and loses the PostHog id merge at sign-in (spec 130)                                                                      |
| The flag is read through the Supabase API on a demo's steps (FR-010 says no database read)                                          | the flag must close the page fast (FR-003); the read is one REST call per instance per 15 seconds                                                          | no flag was rejected in the spec; a flag baked into the build cannot close the page                                                                                             |
| A subclass of the facade                                                                                                            | the protected members are the only way to reuse the live snap without editing the facade's public API                                                      | composition needs the same members public                                                                                                                                       |
