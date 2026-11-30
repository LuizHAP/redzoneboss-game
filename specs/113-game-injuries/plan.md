# Implementation Plan: Injuries in Games

**Branch**: `lpansarini/red-113-lesoes-nos-jogos` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/113-game-injuries/spec.md`

## Summary

Players get hurt in games, miss weeks and come back. A pure, seeded rule in the engine package draws
an injury on collision plays (runs, passes, returned kickoffs) from a generator with its own salt, so the
plays before a game's first injury do not move. Both simulation paths call it: the instant
`MatchEngine` through its declared but unused `enableInjuries`, `SimulationPlayer.injury` and `'injury'`
event, and the live/background worker through one funnel after `executePlay` (the live game, the
week's other games and the fast forward all run there). A hurt player leaves for the rest of the game
and the starters are chosen again without him; the live game keeps the new starters in its saved
`rosters` and the injuries in its `Situation`. Each injury is saved, career-scoped, in a new
`injuries` table when its game is final (the week's other games carry theirs on the last decided play
until they are revealed). `advanceSeasonWeek` takes a week off each open injury once per closed week,
`runOffseason` heals them all, the loads of a game's players and the Central's lineup strength leave the hurt out.
The Roster marks hurt players with the weeks left, the modal shows the injury and "Place on IR" for
the hurt only; IR needs an open injury, lasts at least 4 weeks and until it heals. The live
play-by-play shows an injury line as the board draws it. An `injury` news type joins the week's 12-item
list by importance, with at most 4 injury stories a week (decided unattended; owner to confirm). One migration: the new table and a nullable column on `decided_plays`.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Next 16 (App Router, Server Components, Server Actions), React 19, Drizzle,
the engine (`@endzone/engine`), the league services (`instantGame`, `backgroundGameSimulation`,
`season`, `roster`, `news`, `hub`, `offseason`)

**Storage**: Supabase Postgres. New table `injuries`, new nullable column `decided_plays.injuries`,
in one new migration written by `yarn db:generate` (research D7)

**Testing**: Vitest. Engine unit and seeded band tests (no database), league services on PGlite,
Testing Library for the Roster, the live play-by-play and the news page

**Target Platform**: the site's Next app on Vercel

**Project Type**: monorepo (shared, engine, database, league, website)

**Performance Goals**: one extra generator and one pass over 22 players per collision play (about 147
a game); no extra query per snap in the live game (the rosters stay in `live_games.rosters`, rewritten only
on an injury). A 200-game seeded band test must finish within its timeout (D1)

**Constraints**:

- the injury draw never reads the game's own generator (D2), so a game with no injury plays as today;
- a game with no career draws no injury (D6), so the base-season snapshot `seededLiveGame.week.json`
  does not change;
- an applied migration is never edited (D7); the release still running during a deploy reads the same
  tables and ignores the new column;
- no pause, popup or choice in the live game (FR-009);
- an injury of the week's other games is written only when its game is revealed to its end (FR-010);
- the two copies of `determineStarters` stay as they are, with a parity test (D4).

**Scale/Scope**: 32 teams, about 147 collision plays and 2 injuries per game (measured, D1), about 35
injuries a week, about 8 to 10 injury stories before the 12-item cut (D12)

## Constitution Check

| Principle                | Check                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | The issue is copied verbatim in the spec. Every task maps to an FR. The plan settles what the spec left to it (rates, weights, paths, storage, the Central, the cap) in research.md. Nothing outside the spec is built (no injury report page, no durability rating, no return in game, no coach choice). Four points are marked for the owner in research D15 (SC-003's unit, SC-006's premise, the cap, returns). |
| II. Tested rules         | Every behavior task names its test, written first, and each is shown to fail with its change reverted (Polish). The rates are asserted as NFL bands over 200 seeded games (SC-001 to SC-003); the week rules, the IR rules, the news rule, the heal and the exclusion from games are asserted on persisted rows and on what the screens show.                                                                       |
| III. Code organization   | New units in their own camelCase folders (`engine/src/injuries/`, `league/src/services/injury/`, `league/src/repositories/injury/`, `league/src/domains/news/rules/injury/`), types in `types.ts`, services under 150 lines, components under 200. No `index`, no barrel. The facade is 1,617 lines already: it grows by calls only, the logic is in `drawWorkerInjury.ts`.                                         |
| IV. Server-authoritative | The server draws every injury from the game's seed, saves them and decides who plays; the client renders the line the response carries and invents nothing. Replays of a seed give the same injuries (SC-005).                                                                                                                                                                                                      |
| V. Isolated environments | One migration from the Drizzle schema, applied by CI on main; tests run on PGlite; the manual check on the local Supabase only (the owner runs `yarn db:reset` for it).                                                                                                                                                                                                                                             |
| VI. Measured             | `player_injured` (new), `roster_status_changed.injured`, `feature_used` `roster.injured_player`, two charts on the engagement dashboard; `catalogCoverage.test.ts` stays green; `/sync-dashboards` after the merge.                                                                                                                                                                                                 |

Gate: pass before research, and again after design, with no deviation.

## Project Structure

### Documentation (this feature)

```text
specs/113-game-injuries/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── injuryRules.md
│   ├── injuryRows.md
│   ├── liveGameInjuries.md
│   ├── rosterInjuries.md
│   ├── injuryNews.md
│   └── injuryAnalytics.md
├── quickstart.md
├── checklists/
└── tasks.md
```

### Source Code

```text
packages/shared/src/types/injury.ts                     # new: INJURY_NAMES, InjuryName, GameInjury
packages/shared/src/types/simulation.ts                 # SimulationResult.injuries
packages/shared/src/types/news.ts                       # NEWS_TYPES gains 'injury'

packages/engine/src/injuries/                           # new, pure
├── types.ts                                            # PositionGroup, Exposed, InjuryDraw
├── injuryConstants.ts                                  # rate, weights, collision plays, weeks split
├── injurySalts.ts
├── positionGroupOf/positionGroupOf.ts (+ .test.ts)
├── exposedPlayers/exposedPlayers.ts (+ .test.ts)
├── drawPlayInjury/drawPlayInjury.ts (+ .test.ts)       # chance, player, weeks, name
├── startersWithout/startersWithout.ts (+ .test.ts)     # parity with the league's determineStarters
├── applyInjury/applyInjury.ts (+ .test.ts)
└── injuryRates.test.ts                                 # SC-001 to SC-003 over 200 seeded games
packages/engine/src/matchEngine/matchEngine.ts          # enableInjuries gate in the factory and the class
packages/engine/src/__tests__/injuryRealism.test.ts     # realism bands with enableInjuries: true

packages/database/src/schema/injuries.ts                # new table
packages/database/src/schema/liveGames.ts               # decided_plays.injuries
packages/database/src/schema/schema.ts                  # export * from './injuries'
supabase/migrations/<timestamp>_game_injuries.sql       # written by yarn db:generate (+ meta/)

packages/league/src/repositories/injury/
├── injuryRows.ts (+ .test.ts)                          # reads; insertInjuries
└── types.ts                                            # OpenInjury
packages/league/src/services/injury/
├── recordGameInjuries.ts (+ .test.ts)
├── closeWeekInjuries.ts (+ .test.ts)
├── healCareerInjuries.ts (+ .test.ts)
└── irRules.ts (+ .test.ts)                             # who may go to IR, who may leave
packages/league/src/services/backgroundGameSimulation/
├── drawWorkerInjury.ts (+ .test.ts)                    # the funnel, plays and kickoffs
├── skillGroupsOf.ts                                    # extracted from weekRosters/assignRosters.ts
├── backgroundGameSimulationFacade.ts                   # calls only
├── types.ts                                            # worker fields, LiveInjuryView
├── liveGameStore/{liveGameStore,situationSchema,types}.ts   # rosters rewrite, injuries in Situation
├── decideWeekGames/decideWeekGames.ts                  # injuries on the isFinal row
├── revealWeekGames/revealWeekGames.ts                  # recordGameInjuries on a final reveal
├── snapSink/{snapSink,types}.ts                        # 'complete' carries injuries
├── weekRosters/weekRosters.ts                          # leaves the hurt out
└── __tests__/liveInjuries.integration.test.ts          # live, sim to end, week games, reopen
packages/league/src/services/instantGame/{simulateInstantGame,prepareTeamRoster,saveInstantGame}.ts
packages/league/src/services/season/advanceSeasonWeek.ts      # closeWeekInjuries
packages/league/src/services/offseason/runOffseason.ts         # healCareerInjuries
packages/league/src/services/career/careerDeletion/deleteLiveAndPlayRows.ts   # deletes injuries
packages/league/src/services/roster/{rosterValidationService,rosterService,createRosterService}.ts   # IR rules
packages/league/src/services/hub/hubSnapshotService.ts         # injured flag
packages/league/src/domains/hub/lineupStrength/{lineupStrength,types}.ts
packages/league/src/domains/news/rules/injury/injury.ts (+ .test.ts)
packages/league/src/domains/news/{types.ts,buildWeekNews/buildWeekNews.ts,weekNewsForTest.ts}
packages/league/src/services/news/generateWeekNews.ts
packages/league/src/services/news/injuryNews.simulation.test.ts   # stories per week, the cap

packages/website/game/server/data/roster/{getRoster,types}.ts
packages/website/game/server/actions/roster/setPlayerStatus.ts
packages/website/game/server/actions/games/{playSnap,finishGame}.ts
packages/website/game/screens/rosterScreen/{rosterScreen.tsx,types.ts}
packages/website/game/components/roster/
├── injuryChip/injuryChip.tsx (+ .test.tsx)             # new
├── playerTable/playerTable.tsx, playerGrid/playerGrid.tsx
└── playerDetailsModal/
    ├── playerDetailsModal.tsx, playerActionOptions.ts
    └── components/playerInjurySection/playerInjurySection.tsx (+ .test.tsx)   # new
packages/website/game/lib/gamePlay/{types,backendPlayEvents,playRow,savedPlayLog}.ts
packages/website/game/components/liveGameUi/broadcastPanels/components/playByPlayList/playByPlayList.tsx
packages/website/game/lib/news/newsTypeLabels.ts
packages/website/lib/analytics/{eventProperties,eventCatalog,featureCatalog}.ts
packages/website/lib/analytics/dashboards/engagementDashboard.ts
```

**Structure Decision**: the engine owns the rule (pure, seeded, no database); the league owns the paths
that call it, the storage and the week; the website owns the labels, the marks and the line. The
facade only calls: the logic is in `drawWorkerInjury.ts`, kept under 150 lines.

### Design source

The build follows the boards of the "Redzone Boss Admin" canvas (page "Carreira"): "Roster · lesões",
"Roster · jogador lesionado" and "Roster · lesões (phone)" (`RosterInjuries`, `RosterPlayerInjured`,
`RosterInjuriesPhone`), and "Jogo · lesão no lance a lance" (`LiveInjury`). Local copies read for this plan:
`/private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/canvas113/project/`.
What they draw, and the copy taken from them:

- the list's status cell holds the status chip and a second red chip, `Out · 5 wks` or `Out · season`;
  the grid card repeats it in its meta line;
- the modal's "Injury" section: Injury "Hamstring", Weeks left "5", Expected back "Week 9"; the actions
  "Place on IR", with "Injured for 5 more weeks: Place on IR is available.", and "Activate from IR"
  with the alert "Can't activate yet: 3 weeks left on the injury.";
- the live log's own row: "Chris Godwin Jr. is hurt (knee) and will not return." with the red dot and
  the "Injury" chip where the yards tag goes.

No board exists for the news story (spec Design source); it reuses the existing card. The first task
of each screen story re-reads the boards and corrects the copy in `contracts/` where it differs.

## Complexity Tracking

No violation to record.
