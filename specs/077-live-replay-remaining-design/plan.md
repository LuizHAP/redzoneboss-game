# Implementation Plan: Every Snap on the Field, and Who Has the Ball

**Branch**: `lpansarini/red-77-replay-do-jogo-ao-vivo-kick-cam-e-o-que-falta-do-design-do` | **Date**:
2026-10-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/077-live-replay-remaining-design/spec.md`

## Summary

Every snap and every kick replays on the live field: highlights keep RED-74's 2.8 s replay, every
other play gets a 1.2 s routine replay with the design's small badge. The server adds the missing
paths (extra points with the miss's side, good two-point tries, the opening kickoff); the website
turns every play into a field replay, gives each its own length, squeezes routine scenes so the
ball stops by 900 ms, and draws the design's incomplete-pass bounce. Possession shows on the ball: a
ring in the color of whoever has it at each moment of a replay, and at rest a ring and an arrow
toward the end zone the next offense attacks (research D1–D11).

## Technical Context

**Language/Version**: TypeScript 5 (Node 24 backend, React 19 + Next.js App Router website)

**Primary Dependencies**: Express, Drizzle (backend); React, Tailwind CSS (website); `@endzone/shared`
types

**Storage**: N/A (no schema change; nothing new is persisted)

**Testing**: Vitest (backend with PGlite, website projects `game` and `site`), Testing Library;
visual frames with a scratchpad harness (jsdom → tailwind → headless Chromium)

**Target Platform**: browsers (desktop and phone widths), Node backend

**Project Type**: web application (monorepo: `packages/backend`, `packages/shared`,
`packages/website`)

**Performance Goals**: replays at 60 fps (SVG, one `requestAnimationFrame` clock per stage, as
RED-74); a whole game at "fast" grows by ≤ ~3 minutes (SC-002, research D11)

**Constraints**: same RNG draws in the same order (seeded games unchanged); components ≤ 200 lines,
services ≤ 150, hooks ≤ 100; the client draws only what the server decided (Principle IV)

**Scale/Scope**: ~145 replays per game; 3 user stories; 2 endpoints gain optional fields

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                | Check                                                                                                                                                                                                                                                                                                   | Status |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-driven           | RED-77 spec with the issue verbatim and the owner's answers; every task maps to an FR; Kick Cam, blocked kicks, pass side and return yards stay in RED-79/RED-80                                                                                                                                        | PASS   |
| II. Tested rules         | PAT miss side: rule test + seeded check that outcomes don't change; every new field and drawing has a test that fails without it (FR-008); `yarn test` per touched workspace                                                                                                                            | PASS   |
| III. Code organization   | new pure modules per responsibility (`routineBadge`, `routineHighlight`, `replayLength`, `squeezeScene`, `possession`, `bounce`); `fieldHighlights.ts` (92 lines) gets the routine part in its own module; components stay under 200                                                                    | PASS   |
| IV. Server-authoritative | paths come from the server; the website builds badges from the server's numbers. Two decisions keep the client honest: a failed two-point try draws no path (research D5); a run for no gain draws the ball still at its line (D7). The bounce is decoration of an incomplete pass the server sent (D8) | PASS   |
| V. Isolated environments | no migration, no data; manual checks on the local stack only                                                                                                                                                                                                                                            | PASS   |

Post-design re-check (after Phase 1): unchanged, PASS. No Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/077-live-replay-remaining-design/
├── spec.md
├── plan.md              # this file
├── research.md          # D1–D11
├── data-model.md
├── quickstart.md
├── contracts/
│   └── live-play-paths.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/backend/src/
├── simulation/playGenerator/specialTeams/
│   └── pat.ts                               # one roll: good, or the miss's side (D4)
└── services/backgroundGameSimulation/
    ├── playPath.ts                          # extraPointPathOf, twoPointPathOf (D4, D5)
    ├── backgroundGameSimulationFacade.ts    # follow-up paths, fallback side, LiveKickoff.path (D6)
    ├── types.ts                             # LiveKickoff.path
    └── playPath.integration.test.ts         # whole games: tries and the opening kickoff (SC-001)

packages/website/game/
├── lib/gamePlay/
│   ├── types.ts                 # FieldHighlight 'routine', RoutineReplay, ServedKickoff path
│   ├── fieldHighlights.ts       # every play and follow-up, routine or highlight (D2)
│   ├── routineHighlight.ts      # a routine replay of a play or follow-up (new)
│   ├── routineBadge.ts          # the design's badge parts and color (D3, new)
│   ├── replayLength.ts          # replayMsOf, ROUTINE_REPLAY_MS, replayPause (D2, new)
│   ├── squeezeScene.ts          # the squeeze, from sceneWords.ts (D2, new)
│   ├── replayScene.ts           # routine squeeze, XP flight, still segment at the line (D4, D7)
│   ├── fieldGoalScene.ts        # extra point flight and badge (D4)
│   ├── incompleteBounce.ts      # the bounce segment (D8, new)
│   ├── possession.ts            # who has the ball at each moment of a scene (D9, new)
│   ├── replayGeometry.ts        # the bounce's hops
│   ├── replayTypes.ts           # 'bounce', SceneBadge.parts, ReplayScene.possession
│   ├── openingKickoff.ts        # the opening kickoff's replay (D6)
│   └── useGameEngine.ts         # pause = sum of replay lengths
├── hooks/useHighlightSequence/  # each replay's own length
└── components/liveGameUi/
    ├── highlightReplay/components/
    │   ├── replayStage/         # replay length, routine badge text, hides the ball at rest
    │   ├── replayBall/          # the holder's ring
    │   └── replayTrail/         # the dotted bounce
    └── fieldVisualization/
        ├── fieldVisualization.tsx           # resting ball at rest with the next offense
        └── components/restingBall/          # ring and arrow (new possessionRing sub-part if needed)
```

**Structure Decision**: the existing monorepo layout; backend changes stay in the special teams
resolver and the live play path builder, website changes in `game/lib/gamePlay` (pure, unit-tested
modules) and the replay and field components.

## Phases and order

1. **Setup**: record RED-74's T016 (PR #37, merge dddfbcc, main's run, finish) in
   `specs/074-ball-trajectory-replay/tasks.md`.
2. **Foundation (blocks US1)**: server paths for tries and the opening kickoff (D4–D6, contract);
   replay length per replay and the pause as their sum (D2).
3. **US1 (P1)**: routine replays for every snap and follow-up, badges, the routine squeeze, the
   extra point scene, the still segment at the line, the bounce, the opening kickoff on the field,
   reduced motion. MVP: the owner's "algumas jogadas não aparecem" answered.
4. **US2 (P2)**: the resting ball's ring and arrow, and the resting ball at the next line at rest.
5. **US3 (P3)**: the possession timeline and the replay ball's ring.
6. **Polish**: gates, the visual harness next to the design, the running game with the owner's ok
   (mid-build checkpoint after US1), SC-002 measured, PR, CI, main's run, `/finish-issue RED-77`.

## Complexity Tracking

None.
