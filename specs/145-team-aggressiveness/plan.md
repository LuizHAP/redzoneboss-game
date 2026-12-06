# Implementation Plan: Team Aggressiveness in the Game, by the Score, with a Coach's Choice, and a Redesigned ESC Menu

**Branch**: `lpansarini/red-145-agressividade-do-time-durante-o-jogo-pelo` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/145-team-aggressiveness/spec.md`

## Dependencies (read before any code)

This change cannot be finished inside this repository alone. Two things come first, in this order.

1. **PR #1, "chore: rename the project to redzoneboss-game"** (open, `local-ci` green, merged by the owner). Today `packages/league/package.json`, `packages/tools/package.json` and `packages/website/package.json` still say `"@endzone/engine": "npm:@luizhap/endzone-engine@1.0.1"`. After PR #1 they say `npm:@luizhap/redzoneboss-engine@1.0.2`, and only the new package name carries the release below. When PR #1 has merged, this branch is rebased on `main` with zero conflicts, `yarn install` runs (`export GITHUB_PACKAGES_TOKEN=$(gh auth token)`), and the baseline suites are green. No code is written before that.
2. **The engine release**, a separate piece of work in the private repository `~/Documents/Projetos/Pessoal/redzoneboss-engine` (currently `1.0.2`, rename only). It has its own spec there (`specs/145-team-aggressiveness-input/`), written from [contracts/engineAggressivenessInput.md](./contracts/engineAggressivenessInput.md), its own band tests, a version bump, a tag and its own CI publish. It is out of this repository's tasks. `tasks.md` has a blocking Phase 0 for it, and every task that needs the new engine input says "waits on T004".

**Status 2026-12-05**: PR #1 merged (f7e15328) and this branch rebased on it; the engine published `@luizhap/redzoneboss-engine@1.1.0` (the level is the eighth argument of the play caller, after `calibration`). T019 bumps to `1.1.0`.

Order: PR #1 merges, then the engine release is published, then this change bumps the dependency (one task, T019). Work that does not need the engine (the level function, the stored choice, the server action, the screen, the menu, the events) can be built and tested before the release is out; the tasks mark what cannot.

The public contract with the engine is only inputs and outputs. No engine rule or number is read or quoted in this repository.

## Summary

Teams stop playing the same way from kickoff to the last whistle. Each team has a level, **conservador**, **equilibrado** or **agressivo**, worked out by the server as a pure function of the team's roster profile, the score from the team's side, and the quarter and clock. The player's coach can fix a level from the ESC menu or leave it on **automático**. The level reaches the engine on every play the server calls (live game, the week's background games, and games the week plays instantly), shows on the live scoreboard with a marker when fixed, and says once when it changes. The ESC menu is rebuilt in the broadcast look, in Portuguese, with the control above its tabs, and a "Menu" button opens it on a phone.

Technical approach:

- **League** (`packages/league`): a new folder `services/teamAggressiveness/` holds the pure level function (starting point from the roster, shift from score and clock, overtime), the level in force (coach's choice over the automatic level) and the view the endpoint returns. `chooseBackgroundPlay` and `instantGame/simulateInstantGame.ts` pass the level to the engine. The coach's choice is one optional field in `live_games.situation` (no migration) and is saved by one new facade method that does not consume a snap number.
- **Website** (`packages/website`): one new Server Action `setAggressiveness`, the level in the live state (`LiveGameStateView` to `ServerGameState` to the engine state), the scoreboard chip, lock and notice, the client's auto-punt rule reading the server's level, the menu split into `pauseModal/components/`, the "Menu" button, and the events and charts.
- **Engine** (separate release): an optional level on the offensive play caller and an optional per-snap level resolver on the whole-game simulation.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19, Node 24

**Primary Dependencies**: Next.js App Router with Server Actions, Tailwind with the broadcast `--bc-*` tokens, Radix UI, Drizzle ORM, Zod, `@endzone/engine` (private, installed as `npm:@luizhap/redzoneboss-engine`), Vitest and Testing Library

**Storage**: Supabase Postgres. One optional key in the `live_games.situation` jsonb, validated by `liveGameStore/situationSchema.ts`. No migration (the same route `seedVariation` took).

**Testing**: `yarn workspace @endzone/league run test <path>` for the league; `yarn workspace @endzone/website run vitest run <path>` for the site and game projects; `yarn test` for everything; band tests for rates (constitution II); table-driven tests for the level function; a revert check per test.

**Target Platform**: the live game screen `/play/game/[gameId]` on desktop and phone (360 and 390 px), light and dark theme

**Project Type**: web application in a Yarn monorepo (league, shared, website)

**Performance Goals**: the level is computed per snap from 22 starters and three numbers; no query is added to a snap. The choice action is one transaction with the row lock the live game already uses.

**Constraints**: components at most 200 lines, hooks 100, services 150; types in `types.ts`; no `index` files; no barrels; comments only for a non-obvious why; the game stays server-authoritative (the client never works out a level); seeded games with no level or "equilibrado" stay byte-identical.

**Scale/Scope**: about 15 new files in the league, 25 in the website (menu pieces, scoreboard pieces, two hooks, one action), 10 edited files; the engine change is its own release.

## Constitution Check

_GATE: must pass before research. Re-checked after the design: no change._

- **I. Spec-Driven from Linear**: RED-145 maps to `specs/145-team-aggressiveness`; the spec copies the issue verbatim. Every hunk maps to an FR in `tasks.md` (each task names its FR). The engine half is scope the spec states (FR-001..005). The "Menu" button is in the spec (FR-028). PASS.
- **II. Tested Rules (NON-NEGOTIABLE)**: the level function has table-driven tests for every band and boundary; the engine effects are asserted as bands over large samples (in the engine repository and again in the league at the call boundary), never as exact values; every FR has a test written first and a revert check per test (Phase N). Tests assert what the user sees (scoreboard, menu, notice) or what is persisted or sent (situation, engine input, events). PASS.
- **III. Code Organization**: new folders and files are `camelCase` and named for what they do (`scoreClockShift.ts`, `startingLevel.ts`, `aggressivenessControl/`); no `index`; no barrels; the 246-line `pauseModal.tsx` is split under 200 into `pauseModal/components/` (FR-029); types in `types.ts`. One recorded exception for the facade file, see Complexity Tracking. PASS with that note.
- **IV. Server-Authoritative, Deterministic Simulation**: the server alone works out the level and hands it to a seeded engine; the same seed and the same levels give the same game. The client shows the level the server sent. Its one rule (FR-015, the auto-punt) reads the server's level and invents no play. A refused choice leaves the old level on screen. PASS.
- **V. Isolated Environments and Versioned Data**: no schema change and no migration; the situation jsonb gains an optional key, so old live games parse. Manual tests run on the local Supabase. PASS.
- **VI. Measured Features**: two browser events and one property on `play_called`, catalog entries, and three charts (spec, Measurement); `catalogCoverage.test.ts` must pass; `/sync-dashboards` runs after the merge. PASS.

## Design decisions (full reasoning in [research.md](./research.md))

1. **Level scale**: `'conservative' | 'balanced' | 'aggressive'` in code and events; the coach's choice adds `'auto'`. Labels: Conservador, Equilibrado, Agressivo, Automático.
2. **Automatic level** = clamp(starting point + shift, conservative, aggressive). The starting point comes from the roster. The shift comes from the score and the clock and is signed by who trails or leads. Exact tables are in research.md (D2, D3) and `data-model.md`; the headline values:
   - bands by game time left: first half (none), third quarter, 4th quarter above 5:00, 4th quarter 2:00 to 5:00, last two minutes;
   - buckets by points: 1 to 8, 9 to 16, 17 or more;
   - shift magnitude 0, 0, 1 in the third quarter; 0, 1, 2 early in the 4th; 1, 2, 2 from 5:00; 2, 2, 2 in the last two minutes;
   - trailing adds it, leading subtracts it; tied adds nothing;
   - overtime: trailing +2, leading -1 (-2 in the last two minutes of the period), tied 0.
   - So trailing by 10 with 4:00 left is agressivo for every team, and leading by 10 is conservador for every team (spec, scenarios 1 and 2).
3. **Starting point** = `tilt + 0.25 x (starters' mean overall - 70)`, where `tilt` is the pass game's strength (2 x QB, WR1, WR2, over 4) minus the run game's (2 x RB1 and the offensive line mean, over 3). Above +3 starts agressivo, below -3 conservador, otherwise equilibrado. The 70 and the 3 are provisional: a calibration task sets them so about a fifth to a third of the 32 real rosters start on each extreme.
4. **No hold**: the level is not held for N plays. It is a function of a per-team score difference (not of possession) and of time that only moves forward, so within a score it changes at most once per band, and a change of score is a real change. A stored hold would add state and risk the byte-identical guarantee. The notice does not flicker because it is announced once per change that arrives with a play, shows 5 seconds, and a second change replaces the first (research D4).
5. **Where the level enters** (FR-012..014): `chooseBackgroundPlay` (live and background plays, the server's 4th-down choice when the client sends `auto`), the instant game through a per-snap resolver (`instantLevelResolver`), and `LivePlayView.aggressiveness` for `play_called`. `chooseConversionPlay` passes it too, if the engine takes it. The client's auto-punt (FR-015) reads `gameState.aggressiveness` from the server.
6. **Storage** (FR-016..020): `situation.coachLevels?: { home?: Level; away?: Level }`, saved by `saveCoachLevel` (lock, update the situation only, keep `snap`, `answer`, `rosters`). It never bumps the snap number, so the next snap the client already asked for stays valid. The answer says `appliesFromNextPlay` when the saved snap is ahead of the snap the client holds.
7. **Menu** (FR-025..030): `pauseModal.tsx` becomes a shell; pieces live in `pauseModal/components/`; the control and the switch sit above the tabs (artboard decision); the selected choice uses the broadcast red (`--bc-live`, `#dc2626`).
8. **Snapshots** (FR-033): the existing seeded tests run with the facade's `aggressiveness: 'off'` option (no level passed, today's calls) and keep their snapshot files untouched. A new seeded test with the default (automatic) mode owns a new snapshot.

## Project Structure

### Documentation (this feature)

```text
specs/145-team-aggressiveness/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions D1..D20 with rationale and alternatives
├── data-model.md        # Level, coach's choice, views, state, notice
├── quickstart.md        # Automated commands and the browser walk-through
├── contracts/
│   ├── engineAggressivenessInput.md   # What the engine release must offer (inputs and outputs only)
│   ├── setAggressivenessAction.md     # The Server Action: input, answers, refusals
│   ├── liveStateLevels.md             # What the live endpoint and the play answer carry
│   ├── analyticsEvents.md             # Events, properties, charts
│   └── pauseMenuUi.md                 # Props, copy, test ids of the menu, control, chip and notice
├── checklists/requirements.md
└── tasks.md             # Written by /speckit-tasks
```

### Source Code (repository root)

New files are marked `+`, edited files `~`. All paths exist or are new files in the right folder.

```text
packages/league/src/services/
├── teamAggressiveness/                                  + new folder
│   ├── types.ts                                         + Level, CoachChoice, TeamLevelView, GameLevelsView
│   ├── scoreClockShift.ts                               + FR-007: band x bucket table, overtime
│   ├── startingLevel.ts                                 + FR-008: roster profile to a base index
│   ├── automaticLevel.ts                                + FR-006, FR-009: base + shift, clamped
│   ├── levelInForce.ts                                  + coach's choice over the automatic level, per side
│   ├── gameLevelsView.ts                                + the two teams' view (FR-023)
│   └── *.test.ts                                        + one test file per file above
├── backgroundGameSimulation/
│   ├── chooseBackgroundPlay.ts                          ~ passes the level in force (FR-012, FR-014)
│   ├── types.ts                                         ~ worker.coachLevels, worker.aggressivenessOff, LiveGameStateView.aggressiveness, LivePlayView.aggressiveness
│   ├── backgroundGameSimulationFacade.ts                ~ option 'off', setCoachLevel, formatLiveGameState, play view level, rosters on read (small hunks)
│   ├── liveGameStore/
│   │   ├── situationSchema.ts                           ~ coachLevels (optional)
│   │   ├── situation.ts                                 ~ toSituation / applySituation
│   │   └── liveGameStore.ts                             ~ saveSituation (update the situation only)
│   └── __tests__/                                       + coachLevel, levelCalling, liveLevelsView integration tests
└── instantGame/
    ├── instantLevelResolver.ts                          + FR-013: the engine's per-snap resolver for two rosters
    └── simulateInstantGame.ts                           ~ passes it to createMatchEngineInstance

packages/website/
├── game/
│   ├── server/actions/games/
│   │   ├── setAggressiveness.ts                         + FR-019: the Server Action
│   │   ├── liveChange.ts                                ~ maps "Game has not kicked off" to a refusal
│   │   └── playSnap.ts                                  ~ play_called gains `aggressiveness`
│   ├── lib/
│   │   ├── aggressiveness/
│   │   │   ├── levelLabels.ts                           + Portuguese labels, one place
│   │   │   └── saveAggressivenessChoice.ts              + client call of the action, last-wins guard
│   │   └── gamePlay/
│   │       ├── serverGameState.ts                       ~ ServerGameState.aggressiveness
│   │       ├── executeBackendPlay.ts                    ~ played result carries the levels
│   │       ├── executePlayAsync.ts                      ~ the auto-punt follows the level (two spots)
│   │       ├── autoPunt.ts                              + the one rule both spots use (FR-015)
│   │       ├── reopenedGame.ts                          ~ levels from the saved game
│   │       ├── types.ts / engineState.ts                ~ `aggressiveness` in the live slice
│   │       └── useGameEngine.ts                         ~ one action `applyAggressiveness` (no logic)
│   ├── hooks/
│   │   ├── useAggressivenessChoice/                     + choice, pending, error, note, event
│   │   ├── useLevelNotice/                              + the 5-second notice
│   │   ├── useLiveGameBroadcast/useBroadcastUiState.ts  ~ openPauseMenu(trigger), the open event
│   │   └── useGameKeyboardShortcuts/                    ~ ESC goes through openPauseMenu('esc')
│   └── components/liveGameUi/
│       ├── pauseModal/
│       │   ├── pauseModal.tsx                           ~ shell under 200 lines
│       │   ├── types.ts                                 + props and tab ids
│       │   └── components/
│       │       ├── pauseHeader/pauseHeader.tsx          + title "Pausa", stadium, close
│       │       ├── aiDecidesSwitch/aiDecidesSwitch.tsx  + "IA decide" and its hint
│       │       ├── aggressivenessControl/aggressivenessControl.tsx  + the four choices, "Agora: ..."
│       │       ├── aggressivenessNote/aggressivenessNote.tsx        + "a partir da próxima jogada"
│       │       ├── pauseTabs/pauseTabs.tsx              + Jogadas, Estatísticas, Decisões
│       │       ├── pauseTabPanels/pauseTabPanels.tsx    + the three contents, unchanged
│       │       └── pauseFooter/pauseFooter.tsx          + "ESC para voltar ao jogo"
│       ├── broadcastScoreboard/
│       │   ├── broadcastScoreboard.tsx                  ~ levels, notice, phone strip
│       │   ├── types.ts                                 ~ props
│       │   └── components/
│       │       ├── scoreboardTeam/scoreboardTeam.tsx    ~ chip beside the team
│       │       ├── aggressivenessChip/aggressivenessChip.tsx   + three bars, label, lock
│       │       ├── levelNotice/levelNotice.tsx          + the one-time notice
│       │       └── levelStrip/levelStrip.tsx            + phone strip under the bar
│       ├── broadcastFieldCard/components/broadcastControls/broadcastControls.tsx  ~ "Menu" button
│       ├── broadcastFieldCard/types.ts                  ~ onOpenMenu
│       ├── broadcastMain/broadcastMain.tsx              ~ passes levels and onOpenMenu
│       ├── broadcastOverlays/broadcastOverlays.tsx      ~ passes the menu's new props
│       └── liveGameBroadcast.tsx                        ~ wiring
└── lib/analytics/
    ├── eventProperties.ts                               ~ two events, `aggressiveness` on play_called
    ├── eventCatalog.ts                                  ~ two entries
    └── dashboards/
        ├── aggressivenessCharts.ts                      + the three charts
        └── engagementDashboard.ts                       ~ spreads them

packages/{league,tools,website}/package.json             ~ the engine dependency (T019, after the release)
```

**Structure Decision**: the rule lives in the league (pure, no I/O, table-tested); the server wiring sits where plays are already called; the website only reads, shows and asks. The menu is split by responsibility into `pauseModal/components/`, as `docs/STYLE_GUIDE.md` asks. The dashboard charts go in a sibling file spread into `engagementDashboard.ts`, as the other chart groups already do (`coachingCharts.ts`, `leagueCharts.ts`), so the spec's three charts are declared in the engagement dashboard without growing a 558-line file.

## Artboard fidelity

The build follows the three published boards (spec, Design source). Where the plan reads a board, or differs, it says why:

- The control and "IA decide" sit **above** the tabs, so they show on every tab; the selected choice is red `#dc2626` (`--bc-live`).
- The board lists "Agora: Equilibrado" in the row under the control. The plan builds it as the control's status line (the level the automatic mode uses now, FR-027), not as a fourth tab; the quickstart compares it with the board.
- The chip has three bars; a fixed level adds a lock tag; the notice reads "TB passou para Agressivo (modo Automático)" and leaves after 5 seconds; on a phone the level moves to a strip under the bar.
- A level the coach picks is not announced by the notice (the player just did it and the chip shows it). The notice announces changes that arrive with a play. This reads FR-022 as "the screen says so", for changes the player did not cause. The owner confirms it (research D12).

## Complexity Tracking

| Violation                                                                                                                                                                                      | Why Needed                                                                                                                                                                                                           | Simpler Alternative Rejected Because                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backgroundGameSimulationFacade.ts` is 1708 lines, far above the service limit, and this change adds about 40 lines                                                                            | The choice needs `loadLiveWorker`, `rebuildLiveWorker` and `formatLiveGameState`, which are private to the facade. Every other hunk is in new files.                                                                 | Splitting the facade is a refactor with no FR (constitution I forbids it here). The new logic is in `teamAggressiveness/`; the facade hunks are one-line calls and one thin method. |
| Files already over their limit on `main` grow by a few lines: the facade 1708 to 1747, `executePlayAsync.ts` 406 to 414, `useGameEngine.ts` 1009 to 1020, `useLiveGameBroadcast.ts` 146 to 153 | Each hunk is the call or the prop that wires the level in (FR-012, FR-015, FR-021, FR-028); the logic itself lives in new small files (`teamAggressiveness/`, `useBroadcastAggressiveness.ts`, `shouldAutoPunt.ts`). | Splitting those files is a refactor with no FR (constitution I). The added lines were kept to the wiring.                                                                           |
| The facade takes an `aggressiveness: 'automatic' \| 'off'` option that only tests use                                                                                                          | Keeps the existing seeded snapshots (`seededLiveGame.week.json`, `seededCareerInjuries.week.json`) untouched, which is the proof of FR-033 (absent level equals today).                                              | Regenerating the snapshots would show a changed diff and lose the proof that "no level" is today's game. A global switch would leak across tests.                                   |
| The engine's per-snap level is a resolver function, not a fixed level per team                                                                                                                 | The level changes during an instant game with the score and the clock; only the game's own loop knows them at each snap.                                                                                             | A fixed per-team level for the whole instant game cannot make a trailing team more aggressive late, which is scenario 6.                                                            |
