# Implementation Plan: A Game's Date Reads the Same Day in Every Time Zone

**Branch**: `lpansarini/red-68-calendario-mostra-o-jogo-um-dia-antes-e-com-horario` | **Date**:
2026-10-14 | **Spec**: [spec.md](spec.md)

## Summary

A game's stored date is a calendar day at midnight UTC. The Central reads it as that day, but three
places read it in the browser's time zone and, west of UTC, show the day before. The schedule card
also prints the zone's offset from midnight as a time ("@ 9:00 PM").

The plan has three parts:

- One formatter for a game's date: the Central's `gameDateLabel`, kept where it is and tested on its
  own (research D1).
- The schedule card, the standings' Games tab and the Compare tab use it. The card drops its time
  (D2–D4).
- Each place gets a component test with the time zone forced to `America/Sao_Paulo`, failing on
  today's code (D5).

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`)

**Primary Dependencies**: none new

**Storage**: none (no migration; the stored value stays as it is)

**Testing**: Vitest with Testing Library, `vi.stubEnv('TZ', …)` for the browser's time zone

**Target Platform**: browser game

**Project Type**: web app (website workspace only)

**Performance Goals**: none

**Constraints**:

- never start dev servers without the owner's ask;
- minimal comments;
- `gameCard.tsx` (243 lines), `gameRecords.tsx` (345) and `teamComparison.tsx` (421) are already
  over the 200-line component limit; they are not refactored. The first two lose their own date
  code, and the third gains one import line.

**Scale/Scope**: one existing helper and its new test, three components and their new tests

## Constitution Check

| Principle                  | Status                                                                         |
| -------------------------- | ------------------------------------------------------------------------------ |
| I. Spec-driven from Linear | Pass: RED-68 verbatim; the owner's answers recorded.                           |
| II. Tested rules           | Pass: each place has a test in `America/Sao_Paulo` that fails without its fix. |
| III. Code organization     | Pass: one existing helper reused; no new module beyond tests; no refactor.     |
| IV. Server-authoritative   | Not affected: display only.                                                    |
| V. Isolated environments   | Pass: no data change.                                                          |

Re-checked after design: no change.

## Project Structure

```text
specs/068-game-date-timezone/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/lib/career/
├── gameDateLabel.ts                  # D1: unchanged
└── gameDateLabel.test.ts             # D1: new, three zones and a date-only value

packages/website/game/components/schedule/
├── gameCard.tsx                      # D2: the label, no time
└── gameCard.test.tsx                 # D5: new

packages/website/game/components/standings/
├── gameRecords.tsx                   # D3: the label, the local formatDate removed
├── gameRecords.test.tsx              # D5: new
├── teamComparison.tsx                # D4: the label
└── teamComparison.test.tsx           # D5: new
```

## Complexity Tracking

None.
