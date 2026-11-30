# Implementation Plan: Retention: Guided First Game on the First Visit

**Branch**: `lpansarini/red-129-retencao-primeira-partida-guiada-no` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/129-guided-first-game/spec.md` (committed `0fe79b40`;
its Clarifications were decided unattended and await the owner's confirmation)

## Summary

A new account's first live game holds after the kickoff and shows a four-step trail in Portuguese,
each step lighting a real element: PLAY/PAUSE (the snap), the caption under the field (the play),
the down and distance on the scoreboard (the 4th down) and the speed button. Jogar or Pular closes
it at once, the game runs on, and the account's state is stored on the server as done. The account
menu gains "Help"; the Help screen gains a card whose "Rever" brings the trail back for the next
live game. The three tutorial events RED-130 catalogued are sent and charted on
"Redzone · Funil de retenção". The old, unmounted tutorial code is removed.

Technical approach (details in `research.md`):

- **State**: one column `users.guided_game` (`due`, `replay`, `done`; default `due`). The migration
  marks every existing account `done` (R8). `getGamePage` reads it beside its other queries (R9);
  two Server Actions write it, without refreshing the page (R10).
- **Holding the first snap**: `proceedToGamePlay({ held: true })` starts the game paused and
  schedules nothing; the trail's close calls the existing `resumeGame()`. A game reopened in the
  middle already opens paused and stays paused after the trail (R1, R2).
- **Keys**: the game's keydown handler returns at once while the trail is open; the trail binds
  ESC to Pular and traps Tab (R3).
- **Overlay**: replaced, not reused. New files within the style guide's limits keep the old
  overlay's behaviour (dim with a cut-out, outline, focus trap, centred fallback) and add what it
  lacked: scrolling the element into view, phone placement, Portuguese copy (R4 to R7).
- **Measurement**: browser events through one module, with a new `replay` property; three charts
  on the retention funnel dashboard with no builder change (R12, R13).

## Technical Context

**Language/Version**: TypeScript 5, React 19.2, Next.js 16.4 App Router (Server Components, Server
Actions, `cacheComponents`), Node 22

**Primary Dependencies**: Drizzle ORM and drizzle-kit, Zod, Tailwind CSS, Radix (the existing
dropdown menu), lucide-react (`CircleHelp`), `posthog-js` through `trackEvent`, Vitest and Testing
Library

**Storage**: Supabase Postgres, one new `users` column through one generated migration with an
appended `UPDATE`; tests on PGlite built from `supabase/migrations`

**Testing**: Vitest. `@endzone/tools`: the migration on a partial chain (PGlite).
`@endzone/website` `server` project: `getGamePage`, `finishGuidedGame`, `replayGuidedGame` on
PGlite. `game` project (jsdom, fake timers, mocked `trackEvent`): the engine's held start on
`liveGameHarness`, the ceremony, the keys, the placement, the overlay, the hook, the live game
screen with the real engine and `snapCheckingServer`, the account menu, the Help card and screen.
`site` project: the catalog, the events test and the dashboard. Manual check in the Orca browser
(`quickstart.md` 3)

**Target Platform**: the game in desktop and phone browsers (360 to 430 px wide, 1280 desktop)

**Project Type**: web application in a Yarn monorepo (`packages/website`, `packages/database`,
`packages/tools`)

**Performance Goals**: the page's extra read runs in parallel with the existing ones; closing the
trail never waits on the network; the overlay re-measures on scroll and resize only while open

**Constraints**: the game's engine rules and the server's snap rule do not change; no engine
change for shorter quarters (spec Clarifications); style guide limits (components 200, hooks 100,
services 150, utils 100, types 150, tests 300 lines); comments only for a non-obvious why; the
Quick Start Guide and the rest of Help and of the live game unchanged (FR-019)

**Scale/Scope**: four steps, one showing per account (plus Rever); a handful of new accounts a
week (spec Measurement)

### Readiness check

- **Validation limits**: no field is typed by the player. The only written value is
  `users.guided_game`, constrained by the check to `due`, `replay`, `done`; both actions take no
  input (`z.undefined()`).
- **Contract status**: everything this builds on is on `main` at `81a11366`: RED-130's three
  catalogued events and `tutorialEventProperties.ts`, the retention funnel dashboard and its
  builders, `playerAction`, `liveGameHarness`, `snapCheckingServer`. Nothing waits on another
  branch.
- **Design source**: the "Redzone Boss Admin" canvas (published), page "Carreira": "Partida guiada
  · 1 O snap" to "4 A velocidade" (`GuidedSnap`, `GuidedPlay`, `GuidedFourthDown`, `GuidedSpeed`
  and their `Phone` versions, component `GuidedGame.dc.html`), "Ajuda · Rever" (`HelpRewatch`,
  `HelpRewatchDone`, `HelpRewatchPhone`), "Menu da conta · Help" (`AccountMenuHelpPhone`,
  component `AccountMenuHelp`). Local copies read for this plan in the session scratchpad
  (`canvas129/project/`). Deviations below.
- **States**: trail: hidden, open on step 1 to 4, target missing (centred card), closing with a
  failed save (no message). Help card: idle, saving, done, failed (`contracts/helpReplay.md`). No
  loading or empty state: the trail's data comes with the page. No-permission: a watched game,
  a finished game and a signed-out visitor never see the trail; Rever without a session shows the
  failure line.
- **Copy**: every new string with its source in `contracts/copy.md`. Portuguese for the trail and
  the card; "Help" in English.
- **Gaps**: answered in the plan, each listed for the owner under "Decisions to confirm".

### Points the brief asked the plan to settle

| Point                                                          | Settled                                                                                                                                                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Holding the first snap before `proceedToGamePlay` schedules it | `{ held: true }` option: paused start, no schedule; `resumeGame()` on close (R1)                                                                                                                              |
| ESC and key conflicts (`gameKeyDownHandler.ts`)                | early return on `guideOpen` before any `preventDefault`; the trail owns ESC and Tab (R3)                                                                                                                      |
| Reuse or replace `TutorialOverlay` / `TutorialTooltip`         | replace; keep their behaviour in new files; remove both (R4)                                                                                                                                                  |
| Scrolling the target into view on a phone                      | `scrollIntoView({ block: 'center' })` per step, re-measure, pure placement tested at phone sizes (R7)                                                                                                         |
| `users` column or `user_settings`                              | `users.guided_game`; the migration sets every existing row `done` (R8)                                                                                                                                        |
| Does `playerAction`'s refresh reset the live screen?           | no: `LiveGameScreen` keeps its first props; the actions still use `refreshes: false` to avoid a useless page re-run (R10)                                                                                     |
| `tutorialEvents.test.ts` and the charts                        | rewritten to assert the events are sent (by one module) and charted; three charts on the funnel dashboard (R12, R13)                                                                                          |
| `existingDashboards.test.ts`                                   | locks only acquisition, engagement and retention; their queries do not change; its snapshot stays (R13)                                                                                                       |
| Dead code                                                      | `WelcomeModal`, `TutorialTooltip`, `TutorialOverlay`, `HelpMenu`, `tutorialContent.ts`, `data-tutorial-target`, the `tutorial-*` CSS, `OnboardingProvider`, Profile's "Replay Tutorial", `resetTutorial` (R4) |

### Decisions to confirm (none blocks the build)

1. **Help card copy.** The plan keeps the spec's FR-014 and FR-015 lines over the board's
   ("Reveja o passo a passo…", "A trilha volta na sua próxima partida."), since the board's line
   also reads as a Central simulation. Proposed default: the spec's lines. The step texts follow the
   boards, as FR-005 states.
2. **Rever on an account that never finished the trail.** `replayGuidedGame` changes only `done`
   to `replay`; a `due` account stays `due`, so its trail still counts as a first view
   (`replay: false`). Proposed default: as planned; the player sees no difference.
3. **FR-023's `step_number` filter.** The funnel filters each step by its id (`snap` …), the same
   events, because the chart builders take no numbers. Proposed default: as planned; the spec's
   wording can be amended to "each step" (spec amendment PENDING OWNER; the plan does not edit the
   spec).
4. **The spec's own Clarifications** were decided unattended and still read "owner to confirm";
   the plan builds them as written.

## Constitution Check

_Checked before research and again after the design: passes, with the deviations recorded in
Complexity Tracking._

- **I. Spec-Driven from Linear**: pass. The work comes from RED-129 with the issue verbatim in the
  spec. Every file below maps to an FR. The three wording points (Decisions 1 to 3) are reported,
  not changed in the spec. RED-128 and the Central are not touched.
- **II. Tested Rules (NON-NEGOTIABLE)**: pass. Every user story's tests are written first and fail
  before its code; `quickstart.md` 2 lists the revert check per behaviour. Tests assert what the
  player sees (the dialog, its text, the lit element's outline, no snap requested), what the server
  stores (`users.guided_game` on PGlite) and what PostHog would receive (mocked `trackEvent`, exact
  properties). No simulation rule changes; the engine's existing tests stay green. Full suites of
  website, tools and database before the commit.
- **III. Code Organization**: pass with recorded deviations. New units are camelCase folders with
  their main file named after them, types in `types.ts`, no `index`, no barrel. New components stay
  under 200 lines, hooks under 100, utils under 100. Two files already over their limit gain a few
  lines (`useGameEngine.ts`, `useLiveGameBroadcast.ts`); `G/lib/gamePlay/types.ts` (294) changes one
  signature (Complexity Tracking). `eventCatalog.ts` shrinks. Comments only for a non-obvious why.
- **IV. Server-Authoritative, Deterministic Simulation**: pass. The trail only delays when the
  browser asks for the first snap; the server still decides every play, the snap numbers and the
  RNG are untouched, and no play is invented. A reopened game resumes where the server has it.
- **V. Isolated Environments and Versioned Data**: pass. One generated migration, newer than
  `20261128135413_account_signup_origin.sql`, with the backfill in the same transaction; no applied
  migration is edited; the `user_settings` tutorial columns stop being used now and are dropped in
  a later release. Manual checks run on the local Supabase only.
- **VI. Measured Features**: pass with a recorded deviation. The three events are in the catalog,
  sent only through `trackEvent`, carry no email, and are charted; the two new features are in
  `featureCatalog.ts`. The events stay browser events (spec Clarifications): the steps exist only
  in the browser, and the outcome is stored on the server as the account's state.
  `/sync-dashboards` runs after the merge.

## Project Structure

### Documentation (this feature)

```text
specs/129-guided-first-game/
├── spec.md
├── plan.md                    # this file
├── research.md                # R1 to R18
├── data-model.md              # users.guided_game, migration, steps, a showing
├── quickstart.md              # automated, revert check, Orca browser, after the merge
├── contracts/
│   ├── guidedGameState.md     # readGuidedGame, GamePage, finishGuidedGame, replayGuidedGame
│   ├── liveGameGuide.md       # props, held start, ceremony, keys, hook, target attributes, overlay
│   ├── helpReplay.md          # account menu Help, Help card states
│   ├── events.md              # the three events, two features, three charts
│   └── copy.md                # every new string and its source
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

`W/` stands for `packages/website/`, `G/` for `packages/website/game/`.

```text
packages/database/src/schema/users.ts                          # GUIDED_GAME_STATES, guidedGame column, check (FR-012)
supabase/migrations/<ts>_guided_first_game.sql                 # generated + UPDATE (FR-012)
supabase/migrations/meta/_journal.json, <ts>_snapshot.json     # generated
packages/tools/src/db/guidedGameMigration.test.ts              # new (FR-012, FR-024)

G/server/data/guidedGame/readGuidedGame.ts                     # new (FR-001)
G/server/data/games/types.ts, getGamePage.ts, getGamePage.test.ts   # guidedGame on the page (FR-001)
G/server/actions/me/finishGuidedGame.ts, .test.ts              # new (FR-009, FR-010)
G/server/actions/me/replayGuidedGame.ts, .test.ts              # new (FR-015)

G/lib/guidedGame/types.ts, guidedGameSteps.ts                  # new: steps, copy, target name (FR-005, FR-006)
G/lib/guidedGame/guidedGameEvents.ts                           # new: the three sends (FR-020, FR-021)
G/lib/gamePlay/types.ts, useGameEngine.ts                      # proceedToGamePlay({ held }) (FR-003)
G/lib/gamePlay/useGameEngineHeldStart.test.ts                  # new (FR-003)
G/hooks/useCoinTossCeremony/useCoinTossCeremony.ts, types.ts, .test.ts   # holdFirstSnap (FR-002, FR-003)
G/hooks/useGameKeyboardShortcuts/gameKeyDownHandler.ts, types.ts, useGameKeyboardShortcuts.test.ts  # guideOpen (FR-004)
G/hooks/useGuidedFirstGame/useGuidedFirstGame.ts, types.ts, .test.ts     # new (FR-002, FR-003, FR-009 to FR-011, FR-020)
G/hooks/useGuidedTarget/useGuidedTarget.ts, .test.ts           # new (FR-007)
G/hooks/useGuidedGameKeys/useGuidedGameKeys.ts                 # new (FR-004, a11y)
G/hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts           # wire the hook (FR-002 to FR-004)
G/components/guidedGame/guidedGameOverlay/guidedGameOverlay.tsx, types.ts, cardPlacement.ts, cardPlacement.test.ts, guidedGameOverlay.test.tsx   # new (FR-006 to FR-008, FR-016)
G/components/guidedGame/guidedGameOverlay/components/guidedGameCard/guidedGameCard.tsx   # new (FR-006, FR-008)
G/components/liveGameUi/types.ts, liveGameBroadcast.tsx        # prop, render the overlay (FR-002)
G/components/liveGameUi/broadcastFieldCard/components/broadcastControls/broadcastControls.tsx   # targets snap, speed (FR-005)
G/components/liveGameUi/broadcastFieldCard/components/playCaption/playCaption.tsx               # target play_call (FR-005)
G/components/liveGameUi/broadcastScoreboard/components/scoreboardClock/scoreboardClock.tsx       # target fourth_down (FR-005)
G/screens/liveGameScreen/liveGameScreen.tsx, liveGameScreen.test.tsx    # pass guidedGame (FR-001)
G/screens/liveGameScreen/liveGameScreenGuidedGame.test.tsx     # new screen test: show, Jogar, Pular, ESC, failed save, reopened (FR-024)
G/screens/liveGameScreen/liveGameScreenGuidedGameRepeat.test.tsx   # new screen test: no repeat, finished, watched (FR-024)
G/__tests__/mocks/guidedGameScreen/renderGuidedLiveGame.tsx    # new test helper

G/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx, .test.tsx   # Help (FR-013)
G/components/help/guidedGameReplayCard/guidedGameReplayCard.tsx, .test.tsx   # new (FR-014, FR-015)
G/screens/helpScreen/helpScreen.tsx, helpScreen.test.tsx (new) # the card above the guide (FR-014, FR-019)

W/lib/analytics/tutorialEventProperties.ts                     # replay (FR-021)
W/lib/analytics/eventCatalog.ts                                # offDashboard removed (FR-022)
W/lib/analytics/featureCatalog.ts                              # two features (FR-013, FR-015)
W/lib/analytics/tutorialEvents.test.ts                         # rewritten (FR-022)
W/lib/analytics/dashboards/retentionFunnelDashboard.ts, .test.ts   # three charts (FR-023)

Removed (FR-016 to FR-018):
G/components/onboarding/tutorialOverlay.tsx, tutorialTooltip.tsx, welcomeModal.tsx, helpMenu.tsx, helpMenu.test.tsx
G/components/onboarding/__tests__/tutorialOverlay.test.tsx, tutorialTooltip.test.tsx, welcomeModal.test.tsx
G/lib/tutorial/tutorialContent.ts
G/lib/onboarding.tsx, G/lib/__tests__/onboarding.test.tsx
G/server/actions/me/resetTutorial.ts, resetTutorial.test.ts
Edited for the removal:
G/components/gameShell/gameShell.tsx                           # OnboardingProvider out
G/screens/profileScreen/profileScreen.tsx, profileScreen.test.tsx   # Tutorial section out
G/screens/rosterScreen/rosterScreen.tsx, G/screens/franchiseScreen/franchiseScreen.tsx,
G/components/roster/{rosterSummary,playerTable,playerGrid,rosterFilters}/*.tsx   # data-tutorial-target out
W/app/globals.css                                              # tutorial-* keyframes and classes out
CLAUDE.md                                                      # the OnboardingContext line
```

**Structure Decision**: the existing monorepo layout. The trail's content and events live in
`G/lib/guidedGame/` (like `G/lib/gamePlay/`), its hooks in `G/hooks/<hook>/` like the live game's
other hooks, its components in `G/components/guidedGame/`, the Help card in `G/components/help/`.
The server read sits in `G/server/data/guidedGame/`, the writes in `G/server/actions/me/` with the
account's other actions. `G/components/onboarding/` keeps only `quickStartGuide.tsx` (FR-019).

### Untouched on purpose

`G/components/onboarding/quickStartGuide.tsx`; the engine (`packages/engine`) and quarter length;
`executePlayAsync.ts` and the 4th-down prompt; `PauseModal`; the Central and RED-128's screens;
`app/play/watch/`, `getWatchGamePage.ts` (only its type omits the new field);
`chartQueries.ts`, `chartFilters.ts`; `existingDashboards.test.ts` and its snapshot;
`user_settings` and `G/server/testing/twoPlayersForTest.ts`; `app/play/help/page.tsx`.

## Prototype deviations (board → build)

| Board element                                     | Build                                                             | Why                                       |
| ------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------- |
| Lit element raised above the dim (`z-index: 3`)   | spread shadow cut-out on a fixed layer, same look                 | stacking contexts on the real screen (R5) |
| Card at fixed coordinates per step                | placed by `cardPlacement.ts` next to the element, arrow toward it | the real layout's heights vary (R7)       |
| Help card text and confirmation line              | the spec's FR-014 and FR-015 lines                                | Decision 1, `contracts/copy.md`           |
| Help card shown in a mock of the Quick Start tabs | the real `QuickStartGuide` below, unchanged                       | FR-019                                    |
| Account menu "What's new" with a "New" chip       | whatever `main` renders today for What's new                      | the chip is RED-121's, not this issue's   |

Everything else (dim strength per theme, ring colours, "n de 4" and dots, button order and sizes,
44 px targets, card width 360 desktop and full width minus 24 on the phone, the Help card's red left
border, the disabled Rever after success, Help's place in the menu and its icon) follows the boards.

## Risks

- **Full live screen in jsdom**: the screen tests render the real broadcast with fake timers.
  If it proves impractical, the fallback in research R15 keeps every requirement covered by the
  slice-mocked broadcast test plus the engine harness.
- **Overlay above the header and Radix layers**: the overlay must sit above the sticky header
  (z-index) and the tactical toasts; checked in the browser. No dropdown can open under it since
  it takes every pointer event.
- **Fullscreen (F)**: F is blocked while the trail is open; if the game was already full screen,
  the fixed overlay is inside `documentElement` and shows.
- **Migration ordering**: another branch merging a migration first forces a regenerate after
  updating with main (`docs/DATABASE_MIGRATIONS.md`). RED-131's branch has no migration today.
- **Merge conflicts with RED-131**: it edits `eventCatalog.ts`, `eventProperties.ts`, the
  acquisition dashboard and the `existingDashboards` snapshot. This plan edits `eventCatalog.ts`
  (three lines and a constant) and does not touch the others; a small conflict at most.
- **Server Actions run one at a time**: Next queues a page's actions, so a slow
  `finishGuidedGame` can delay the first `playSnap` after Jogar by its round trip (research R11).
  Accepted for now.
- **Small sample**: the charts read as a direction, not a proof (spec Measurement).
- **Copy decisions** wait on the owner (Decisions to confirm).

## Complexity Tracking

| Violation                                                                                    | Why Needed                                                                                                                                 | Simpler Alternative Rejected Because                                                                                                                              |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useGameEngine.ts` (1004 lines, its documented deviation) gains about 6 lines                | the held start must be decided where `proceedToGamePlay` writes `stateRef` and schedules the snap (R1)                                     | a gate outside the engine runs after the snap is scheduled; splitting the engine is outside the issue (constitution I)                                            |
| `useLiveGameBroadcast.ts` (131 lines, hook limit 100) gains about 6 lines                    | it is the one place that wires the ceremony, the keys and the screen; the trail must reach all three                                       | a second container hook would read the same slices again and pass the same callbacks; a refactor of the hook is outside the issue                                 |
| `G/lib/gamePlay/types.ts` (294 lines, types limit 150) changes one signature                 | `proceedToGamePlay`'s type lives there                                                                                                     | moving the actions' type is an unrelated refactor                                                                                                                 |
| Browser-sent funnel events (constitution VI says the server sends funnel and outcome events) | the steps exist only in the browser; RED-130 catalogued them as browser events; the outcome is stored on the server as `users.guided_game` | sending them from `finishGuidedGame` would lose `tutorial_shown` and every step completed before a page leave, and a failed save would drop the outcome event too |
