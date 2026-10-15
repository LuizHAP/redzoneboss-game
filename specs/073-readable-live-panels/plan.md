# Implementation Plan: The Pause Statistics, the Week Ticker and the Linescore Read in Both Themes

**Branch**: `lpansarini/red-73-estatisticas-da-pausa-ticker-da-semana-e-total-do-placar` |
**Date**: 2026-10-15 | **Spec**: [spec.md](spec.md)

## Summary

Three fixed colors on the live game read poorly in one theme. The pause statistics move from fixed
white to the theme's text (research D1); the week ticker keeps its dark bars in both themes with light
text, darker winner and own-game bars and a dark middle cell (D2); the linescore's home total moves
from a background token to white, like the quarter values, and the visitor's total too (D3). One component test per fix, failing on today's
code (D4).

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`), Tailwind CSS

**Primary Dependencies**: none new

**Storage**: none

**Testing**: Vitest with Testing Library and user-event; class checks like RED-50

**Target Platform**: browser game

**Project Type**: web app (website workspace only)

**Performance Goals**: none

**Constraints**:

- never start dev servers without the owner's ask;
- minimal comments;
- `playerStatsPanel.tsx` (420 lines), `scoreDisplay.tsx` (256) and `weekScoreboard.tsx` (216) are
  already over the 200-line component limit; this change swaps classes only and does not refactor
  them.

**Scale/Scope**: class changes in three components, three test files

## Constitution Check

| Principle                  | Status                                                |
| -------------------------- | ----------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-73 verbatim; the owner's answers recorded.  |
| II. Tested rules           | Pass: seven component tests fail on today's code.     |
| III. Code organization     | Pass: class changes only; no new module; no refactor. |
| IV. Server-authoritative   | Not affected: display only.                           |
| V. Isolated environments   | Pass: no data change.                                 |

Re-checked after design: no change.

## Project Structure

```text
specs/073-readable-live-panels/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/components/liveGameUi/
├── playerStatsPanel.tsx (+ test)          # D1
├── weekScoreboard/weekScoreboard.tsx (+ test)   # D2
└── scoreDisplay.tsx (+ test)              # D3
```

## Complexity Tracking

None.
