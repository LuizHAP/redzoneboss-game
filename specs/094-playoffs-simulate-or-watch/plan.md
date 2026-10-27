# Implementation Plan: Playoffs without your team: simulate the rest or watch the games

**Branch**: `lpansarini/red-94-simular-o-resto-dos-playoffs-quando-o-time-esta-fora` | **Date**:
2026-10-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/094-playoffs-simulate-or-watch/spec.md` (RED-94 and
RED-95, merged by the owner)

## Summary

Every playoff game without the player's team becomes a decided game: the seeded week player the
live game already uses plays it to its end once, its plays go to `decided_plays`, and from then on
they are only revealed. The advance decides a round's scheduled games before revealing it to the
end, so round-by-round, "Simulate the rest" (a client loop of one advance per round) and watching
all leave the same season. Watching opens a Brasfoot-style round screen (`/play/watch`): every game
of the round on one round clock the client paces (a tick every 500 ms, 20 game seconds per tick at
the default speed, 90 s of game time plus short holds on scores: 90 to 150 s a round), with a feed
of scoring plays and a hold on each touchdown. Any game can be opened on the live broadcast (`/play/watch/[gameId]`) through a
spectator provider; its plays reveal the whole week, so the round moves with it. The week card
offers both choices when the team is out (only watching on the 1 seed's bye), and the Central shows
the full bracket once the season is complete. No schema change.

## Technical Context

- **Language/Version**: TypeScript 5, Node 22; Next.js 16.1 App Router (React 19) for the game.
- **Primary Dependencies**: Drizzle ORM, Zod 4, `@endzone/league` (season advance, background game
  simulation, hub), `@endzone/engine` through the facade's week player, PostHog through the RED-93
  catalog.
- **Storage**: Supabase Postgres; no migration. `decided_plays`, `plays`, `games`, `seasons` and
  `team_stats` are used as they are ([data-model.md](data-model.md)).
- **Testing**: Vitest on PGlite built from the migrations (league; website game project for actions,
  hooks and components). Determinism tests compare whole seasons played by different paths.
- **Target Platform**: Vercel (Fluid Compute, Node runtime) in production; the local stack for
  development. The Express backend keeps today's advance (no week player passed).
- **Project Type**: monorepo web app (`packages/league`, `shared`, `website`).
- **Performance Goals**: one advance of a playoff round, deciding up to 6 games, within the time a
  regular-season kickoff takes today to decide 15 (a few seconds locally); one `watchTick` or `watchSnap`
  in the time of a live snap (one locked transaction, batched writes), well under the 500 ms tick.
- **Constraints**: Supavisor allows one query in flight per connection, so every write stays a
  batched statement inside one transaction (memory: production game DB hang); the old release runs
  on the same schema until the deploy (no schema change makes this trivial); deterministic results
  per game.
- **Scale/Scope**: closed beta; per career, at most 13 playoff games a season.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                | How the plan complies                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Status |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-driven from Linear               | The spec holds RED-94 and RED-95 verbatim, the merge decision and the three clarifications. Every change maps to an FR in [contracts/functionMap.md](contracts/functionMap.md). The `revealWeekToEnd` lock (R9) is needed by FR-014, and moving playoff games off `simulateGameQuick` (R1/R2) by FR-015.                                                                                                                                                                                                 | PASS   |
| II. Tested rules                         | Tests per rule: who gets which choice (R4), the advance deciding a playoff round, the shortcut loop and its failure stop, the watch actions (open, tick, stale clock, to end, snap, stale ordinal), the round clock's pace and holds, the reveal lock, the paths, and season equality across round-by-round, shortcut and watching (SC-003). Assertions on what is persisted and what the card and screen show.                                                                                          | PASS   |
| III. Code organization                   | New units in camelCase folders (`domains/hub/playoffChoices`, `services/watchGame/*`, `server/actions/watch/*`, `hooks/useRoundClock`, `hooks/useSimulateRest`, `screens/watchRoundScreen`, `screens/watchScreen`, `components/hq/weekGameCard/components/playoffChoicesAction`, `components/hq/seasonBracket`); types in `types.ts`; services ≤ 150 lines, hooks ≤ 100, components ≤ 200. `useGameEngine` (944 lines) is not touched; a watched game reaches it through `lib/gamePlay/watchedGames.ts`. | PASS   |
| IV. Server-authoritative, deterministic  | Every playoff game without the player's team is decided by the seeded week player on the server; the client only paces the reveal and renders it. No client-made play.                                                                                                                                                                                                                                                                                                                                   | PASS   |
| V. Isolated environments, versioned data | No migration. Local tests on PGlite.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | PASS   |
| VI. Measured features                    | `week_advanced.via`, `playoff_watch_opened`, `playoff_watch_ended`, two `feature_used` entries, engagement charts ([contracts/analytics.md](contracts/analytics.md)).                                                                                                                                                                                                                                                                                                                                    | PASS   |

No violations; Complexity Tracking stays empty.

**Post-design re-check (after Phase 1)**: still PASS. The design adds two pages, five actions, one
hook and one provider in existing layers; no schema, no new package.

## Project Structure

### Documentation (this feature)

```text
specs/094-playoffs-simulate-or-watch/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── weekCard.md        # playoffChoices and the card's actions
│   ├── watchActions.md    # the round screen, one opened game, their actions
│   ├── advance.md         # advanceSeasonWeek's week player, advanceWeek's via, the shortcut loop
│   ├── analytics.md
│   └── functionMap.md     # every file touched → FR
├── checklists/requirements.md
└── tasks.md               # /speckit-tasks
```

### Source Code (repository root)

```text
packages/shared/src/types/hub.ts                      # HubWeekCard.playoffChoices
packages/league/src/
├── domains/hub/
│   ├── buildWeekCard/buildWeekCard.ts                # sets playoffChoices
│   └── playoffChoices/playoffChoices.ts              # who is out, who may watch (R4)
├── services/season/
│   ├── advanceSeasonWeek.ts                          # optional week player: decide, then reveal (R2)
│   └── decideRoundGames/decideRoundGames.ts          # decide + save a week's scheduled games
├── services/backgroundGameSimulation/
│   ├── decideWeekGames/decideWeekGames.ts            # exclusion of the live game made optional
│   └── revealWeekGames/revealWeekToEnd.ts            # season row lock (R9)
├── services/season/stages/playoffGameId.ts           # playoff ids from season, round, matchup (R11)
└── services/watchGame/
    ├── openWatchRound.ts                             # decide or advance, then the round (R7)
    ├── revealRoundTo.ts                              # reveal the week to a round clock, answer it
    ├── roundState.ts, roundClock.ts, roundScoring.ts # games' lines, round clock, scoring feed
    ├── scoringPlay.ts                                # who scored a saved play, and how
    ├── revealWatchedPlays.ts, readWatchedGame.ts,
    │   watchedGameRows.ts                            # one game: reveal its next snap, read it (R8)
    ├── watchedPlayViews.ts                           # decided rows → play views, paths (R10)
    └── types.ts
packages/website/
├── app/play/dashboard/page.tsx                       # bracket when the season is complete (R5)
├── app/play/watch/page.tsx                           # the round screen
├── app/play/watch/[gameId]/page.tsx                  # one game opened from the round
├── game/server/data/games/{getWatchGamePage,gamePageParts}.ts   # one watched game's data
├── game/server/actions/season/advanceWeek.ts         # via, week player
├── game/server/actions/watch/{watchRound,watchTick,watchRoundToEnd,watchSnap,readWatchState}.ts
├── game/hooks/useAdvanceToNextWeek/                  # playoff games no longer instant-simulated
├── game/hooks/useSimulateRest/                       # the shortcut loop (R3)
├── game/hooks/useRoundClock/                         # the round's ticks, speed, holds (R7)
├── game/screens/watchRoundScreen/                    # rows, scoring feed, controls
├── game/lib/gamePlay/{watchedGames,requestSnap,backendPlayEvents,
│   fallbackPlayDescription,periodLabel}.ts          # the live engine plays a watched game (R8)
├── game/screens/watchScreen/watchScreen.tsx          # one opened game
├── game/components/liveGameUi/...                    # spectator mode of the broadcast and final modal
├── game/components/hq/weekGameCard/...               # the two choices
├── game/components/hq/seasonBracket/seasonBracket.tsx
├── game/navigation/gamePaths.ts                      # watchRound, watch(gameId)
└── lib/analytics/{eventProperties,eventCatalog,featureCatalog}.ts, dashboards/engagementDashboard.ts
```

**Structure Decision**: the rules (who may choose, what to watch, how a round is decided and
revealed) live in `@endzone/league` next to the hub and the background simulation they extend; the
site holds the page, actions and screens, as every game feature since RED-82.

## Complexity Tracking

None.
