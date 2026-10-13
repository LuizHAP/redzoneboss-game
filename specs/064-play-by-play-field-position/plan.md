# Implementation Plan: The Play-by-Play Shows Where Each Play Started, on the Right Side

**Branch**: `lpansarini/red-64-play-by-play-mostra-o-lado-do-campo-errado-e-a-posicao` |
**Date**: 2026-10-13 | **Spec**: [spec.md](spec.md)

## Summary

Each play-by-play row shows the spot after the play and names "Own" after the home team whoever has
the ball. The event gets the spot of the snap from the play, labeled as the field labels it, and the
row prints it as it is (research D1, D2). Team ids in descriptions resolve to their own names (D3).

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`)

**Primary Dependencies**: none new

**Storage**: none

**Testing**: Vitest with Testing Library (`playByPlayCommentary.test.tsx`,
`executeBackendPlay.test.ts`)

**Target Platform**: browser game

**Project Type**: web app (website workspace only)

**Performance Goals**: none

**Constraints**: never start dev servers; minimal comments; components ≤200 lines (the component is
already 429 and only shrinks here)

**Scale/Scope**: two source files and their tests

## Constitution Check

| Principle                  | Status                                                              |
| -------------------------- | ------------------------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-64, issue verbatim, owner's answer recorded.              |
| II. Tested rules           | Pass: each fix has a test shown failing without it (research D4).   |
| III. Code organization     | Pass: edits only; the oversized component loses code.               |
| IV. Server-authoritative   | Pass: the client labels the server's own line; no play is invented. |
| V. Isolated environments   | Pass: no data change.                                               |

## Project Structure

```text
specs/064-play-by-play-field-position/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/
├── lib/gamePlay/executeBackendPlay.ts            # fieldPosition from play.yardLine
├── lib/gamePlay/executeBackendPlay.test.ts
├── components/liveGameUi/playByPlayCommentary.tsx  # label as it is; team ids by the map
└── components/liveGameUi/playByPlayCommentary.test.tsx
```

No data model or interface changes, so no `data-model.md` or `contracts/`.

## Complexity Tracking

None.
