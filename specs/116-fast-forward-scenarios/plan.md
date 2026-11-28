# Implementation Plan: Fast-Forward a Test Career to a Scenario

**Branch**: `lpansarini/red-116-admin-cenarios-no-avanco-rapido-da` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/116-fast-forward-scenarios/spec.md`

## Summary

The admin fast-forward (RED-96) gains ten scenario targets: alive in or eliminated in each playoff
round, champion, fired. A scenario run plays the same weeks through the same path. The career team's
own game is kicked off once, then played out in attempts: each attempt finishes the game with a seed
variation inside one transaction and keeps it only when the result is the one the scenario needs;
otherwise the transaction rolls back and the next variation is tried. Variation 0 is today's seed, so
every game outside a scenario run is unchanged. The variation is kept in the game's saved live
situation, so a steered game still replays from its seed. A week's attempts may spread over several
server calls. The run stops where the scenario is seen, fails with a reason when it cannot get there,
and refuses up front what is already out of reach. Only careers owned by an admin get scenarios.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Next 16 (App Router, Server Actions), Drizzle, Zod, the league services
(`backgroundGameSimulation`, `fastForward`, `season`, `job`)

**Storage**: Supabase Postgres. No migration: the scenario and its counters go into the existing
`careers.fast_forward` jsonb (RED-96), the seed variation into the existing `live_games.situation`
jsonb (research D1, D6)

**Testing**: Vitest on PGlite (league services, website server actions), Testing Library for the admin
screen

**Target Platform**: the site's Next app on Vercel (300 s per function)

**Project Type**: monorepo (league, website)

**Performance Goals**: no server call of a scenario run above 100 s (SC-004). Measured on PGlite: an
attempt 0.35–0.39 s, rolled back or kept; a kickoff 0.23 s (research D4). Production: 4.0 s per
attempt, so 10 attempts per call (about 40 s) plus a 60 s guard (research D3)

**Constraints**:

- seeds of normal play byte-identical, so `seededLiveGame.test.ts` and the seeded simulation suites
  do not change (SC-003);
- a rejected attempt leaves no row behind (SC-006);
- the release still running during a deploy reads the new jsonb fields without error (research D1).

**Scale/Scope**: one run per career at a time; a scenario season is about 20 steps plus pending
steps; at most 40 attempts per team game

## Constitution Check

| Principle                | Check                                                                                                                                                                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I. Spec-driven           | Issue copied verbatim in the spec; the three open questions answered unattended with the defaults (Clarifications), owner to confirm. Every task maps to an FR. No scope decision taken here: the attempt count, the Wild Card loss rule and the storage are plan decisions the spec leaves open.                  |
| II. Tested rules         | Each FR has a test written first: seed variation 0 equals today's seed; a rejected attempt leaves nothing; a variation replays the same game; one league run per scenario from week 1 (FR-013); every refusal case (SC-005); the gate; the pending and failed steps; the event. The revert check is a Polish task. |
| III. Code organization   | New units in their own camelCase folders under `fastForward/scenario/` and `careerFastForwardScreen/components/`, types in `types.ts`, services under 150 lines, components under 200, the hook under 100. One exception: `backgroundGameSimulationFacade.ts` (Complexity Tracking).                               |
| IV. Server-authoritative | The server decides every play; the engine plays every steered game. Only the seed is chosen, and it is kept with the game, so it replays from `(gameId, snap, variation)`. No score is written by hand.                                                                                                            |
| V. Isolated environments | No migration. Tests on PGlite; the manual check on the local Supabase only.                                                                                                                                                                                                                                        |
| VI. Measured             | `admin_career_fast_forwarded` gains `target: 'scenario'`, `scenario`, `steered_games`, `attempts` (spec Measurement). Stays `offDashboard`, so no dashboard change and no `/sync-dashboards`.                                                                                                                      |

Gate: pass before research, and again after design, with the one deviation below.

## Project Structure

### Documentation (this feature)

```text
specs/116-fast-forward-scenarios/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/adminFastForwardScenarios.md
├── quickstart.md
├── checklists/
└── tasks.md
```

### Source Code

```text
packages/league/src/services/backgroundGameSimulation/
├── snapSeed/snapSeed.ts                    # seedOf(gameId, snap, variation = 0)
├── snapSeed/snapSeed.test.ts               # + variation 0 is today's seed
├── types.ts                                # BackgroundGameWorker.seedVariation
├── liveGameStore/situation.ts              # seedVariation in/out of the situation
├── liveGameStore/situationSchema.ts        # seedVariation optional
├── liveGameStore/situation.test.ts         # + round trip
├── backgroundGameSimulationFacade.ts       # seedForChange reads it; finishLiveGame(gameId, steer?)
└── steer/                                  # new
    ├── types.ts                            # SteerOptions
    ├── rejectedAttemptError.ts
    └── steeredFinish.test.ts               # rollback leaves nothing; same variation, same game

packages/league/src/services/fastForward/
├── types.ts                                # FastForwardScenario, target, mark fields, step fields
├── targetReached/targetReached.ts          # scenario target: not a calendar target
├── fastForwardMark/fastForwardMark.ts      # touchMark writes the run's progress
├── fastForwardWeek/fastForwardWeek.ts      # playTeamGame hook, pending step, dismissal
├── fastForwardWeek/fastForwardWeek.test.ts # + pending week stays open; + dismissal returned
└── scenario/                               # new
    ├── scenarioAttempts.ts                 # 40 per game, 10 per call, 60 s
    ├── scenarioKey.ts                      # alive_wild_card … fired
    ├── scenarioNeed/scenarioNeed.ts (+ .test.ts)
    ├── scenarioStanding/readScenarioStanding.ts, types.ts
    ├── scenarioOutcome/scenarioOutcome.ts (+ .test.ts)     # reached, failure
    ├── scenarioRefusal/scenarioRefusal.ts (+ .test.ts)
    ├── needMet/needMet.ts, projectedSeed.ts                 # predicates run in the attempt's transaction
    ├── steerTeamGame/steerTeamGame.ts (+ .test.ts)          # the attempts of one call
    └── scenarioStep/
        ├── scenarioStep.ts, types.ts                        # one call of a scenario run
        ├── wildCardRun.test.ts
        ├── championRun.test.ts
        ├── eliminatedDivisionalRun.test.ts
        ├── eliminatedConferenceRun.test.ts
        ├── eliminatedSuperBowlRun.test.ts
        └── firedRun.test.ts
packages/league/src/testing/scenarioRunForTest.ts            # the action's loop, for the run tests

packages/website/admin/server/actions/careers/
├── fastForwardTargetSchema.ts              # + scenario
├── startFastForward.ts                     # gate + refusal
├── refuseScenarioStart.ts                  # new: the gate and scenarioRefusal, as AdminRefusal
├── fastForwardStep.ts                      # scenario branch
├── runScenarioStep.ts                      # new: progress, end, failure of a scenario step
├── cancelFastForward.ts                    # plays out a game left mid-attempts
├── sendRunEnded.ts                         # target scenario, scenario, steered_games, attempts
└── fastForwardScenario.test.ts             # new
packages/website/lib/analytics/eventProperties.ts            # the event's new properties
packages/website/admin/lib/scenarioLabels.ts (+ .test.ts)    # new: Portuguese labels
packages/website/admin/lib/careerLabels.ts                   # targetLabel for a scenario
packages/website/admin/screens/careerFastForwardScreen/
├── careerFastForwardScreen.tsx             # scenario stop line, end message, steered tag
├── careerFastForwardScreen.test.tsx        # + scenario cases
├── types.ts                                # DoneStep.steeredGames
├── useFastForwardRun.ts                    # pending steps, steeredGames
└── components/
    ├── targetPicker/targetPicker.tsx, types.ts   # "Calendário" label, scenario group
    ├── scenarioPicker/scenarioPicker.tsx, types.ts   # new
    └── runEnd/runEnd.tsx, types.ts                   # new: reached / failed end
```

**Structure Decision**: the league owns the rules (seed variation, attempts, need, stop points,
refusals, one scenario step); the website owns the gate's answer, the mark's progress, the event and
the screen, as in RED-96. No change to `app/admin/careers/[careerId]/page.tsx`: the screen already
receives `career.ownerIsAdmin`.

### Design source

Published boards on the "Redzone Boss Admin" canvas, first page: "Carreira · avanço com cenário
(RED-116)" (`CareerScenario`), "…, carreira de jogador" (`CareerScenarioPlayer`), "Carreira ·
cenário alcançado" (`CareerScenarioReached`), "Carreira · cenário fora de alcance"
(`CareerScenarioUnreachable`). The build follows their layout. Their Portuguese strings and the
20-attempt figure are proposals: the plan uses 40 attempts (research D3), and the strings the boards
did not draw are marked _proposal_ in the contract.

## Complexity Tracking

| Violation                                                                       | Why Needed                                                                                                                          | Simpler Alternative Rejected Because                                                                                                          |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `backgroundGameSimulationFacade.ts` (about 1,590 lines) grows by about 25 lines | The attempt must run inside `finishInOneChange`'s transaction, which is private to the facade, and `seedForChange` lives there too. | Moving `finishInOneChange` out of the facade is a refactor of the live game path no FR asks for (constitution I: no opportunistic refactors). |
