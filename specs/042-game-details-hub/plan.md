# Implementation Plan: Game details on the Central

**Branch**: `lpansarini/red-42-detalhes-dos-jogos-na-central-horario-do` | **Date**: 2026-11-08 | **Spec**: [spec.md](./spec.md)

## Summary

`HubGame` (the Central's per-game data in the snapshot) gains `kickoff`, `live` and `matchup`. The
league package fills them while it builds the snapshot: the kickoff from the week's games, the
live clock from the quarter and time the worker already stores on the game, the division tag and
the stadium from the two teams. The Central's components read them where the design shows them. No
schema change.

## Technical Context

TypeScript 5, React 19, Vitest + Testing Library. Data comes from `games` (`scheduled_date`,
`quarter`, `time_remaining`, `status`), `teams` (`conference`, `division`) and `stadiums`. No new
dependency, no migration.

## Constitution Check

| Principle                | Check                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | Issue verbatim in the spec; the score stays out until RED-36                                             |
| II. Tested rules         | Kickoff assignment, live label, division tag and stadium tested at the domain and at the screen          |
| III. Code organization   | New `assignKickoffs/` unit in `domains/hub`, labels in their own files, components under the size limits |
| IV. Server-authoritative | The server fills every field; the browser only formats                                                   |
| V. Isolated environments | No schema change, so no migration                                                                        |
| VI. Measured             | None: display only, stated in the spec's Measurement section                                             |

Gate: pass.

## Source Code

```text
packages/shared/src/types/hub.ts                                   # HubGame: kickoff, live, matchup
packages/league/src/domains/hub/assignKickoffs/                    # slots per week, pure
├── assignKickoffs.ts
├── kickoffSlots.ts
└── assignKickoffs.test.ts
packages/league/src/domains/hub/toHubGame/                          # fills the three fields
packages/league/src/domains/hub/buildHubSnapshot/                   # passes the week's games and the teams
packages/league/src/services/hub/hubSnapshotService.ts              # loads quarter, time and stadiums
packages/website/game/lib/career/{gameDateLabel,kickoffLabel,liveLabel}.ts
packages/website/game/components/hq/weekGameCard/                   # header, center, tag, stadium
packages/website/game/components/hq/aroundTheLeague/                # kickoff or live clock per game
packages/website/game/components/hq/teamCalendar/                   # kickoff per row
packages/website/game/__tests__/mocks/hubSnapshot.ts                # new fields
```

**Structure Decision**: derive instead of store. `scheduled_date` is the week's Thursday
(`weekOneDate` is Labor Day plus three), so the week's games get their slots from one sorted pass
over the games of that week.

## Complexity Tracking

None.
