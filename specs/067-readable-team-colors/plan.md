# Implementation Plan: Team Colors Readable on Every Screen, in Both Themes

**Branch**: `lpansarini/red-67-textos-na-cor-do-time-ficam-ilegiveis-no-tema-escuro` | **Date**:
2026-10-14 | **Spec**: [spec.md](spec.md)

## Summary

The game uses team colors directly as text color in 56 places, and many of them fail 4.5:1 on one
theme or the other. The plan has three parts:

- A function turns a team color into a readable text color for the surface behind it, keeping the
  team's hue (research D1).
- A hook gives components that function for the current theme (D2).
- Every place goes through it (D3), with a guard test that fails on any raw team text color left in
  the game (D4).

RED-50's fixed white text on the 4th down card and the play-by-play becomes theme text colors (D5).

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`), next-themes

**Primary Dependencies**: none new

**Storage**: none

**Testing**: Vitest with Testing Library; a source-scanning guard test

**Target Platform**: browser game

**Project Type**: web app (website workspace only)

**Performance Goals**: none; the adjustment is a few arithmetic steps per color, per render

**Constraints**:

- never start dev servers without the owner's ask;
- minimal comments;
- oversized components only gain a hook call and the wrapped colors.

**Scale/Scope**: one helper, one hook, the components with team-colored text, and two components for
RED-50

## Constitution Check

| Principle                  | Status                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-67 with RED-50 folded in, both verbatim, the owner's answers recorded.      |
| II. Tested rules           | Pass: the 64 colors in both themes are tested; the guard fails on any raw text color. |
| III. Code organization     | Pass: one helper and one hook in `game/lib/teamColor/`; components only call them.    |
| IV. Server-authoritative   | Not affected: display only.                                                           |
| V. Isolated environments   | Pass: no data change.                                                                 |

## Project Structure

```text
specs/067-readable-team-colors/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/lib/teamColor/
├── readableTeamColor.ts (+ test)      # D1: contrast and the shade adjustment, THEME_SURFACES
├── useTeamTextColor.ts (+ test)       # D2: the theme-aware function components call
└── noRawTeamTextColor.test.ts         # D4: no raw team text color anywhere in the game

packages/website/game/ (components and screens with team-colored text)   # D3
packages/website/game/components/liveGameUi/tacticalPrompts.tsx, playByPlayCommentary.tsx  # D5
```

## Complexity Tracking

None.
