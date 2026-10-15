# Implementation Plan: The Game Shows Its Own Name, Never "Endzone"

**Branch**: `lpansarini/red-69-jogo-ao-vivo-ainda-se-chama-endzone-live` | **Date**: 2026-10-14 |
**Spec**: [spec.md](spec.md)

## Summary

Three texts in the game contain "endzone": the live bar's "ENDZONE LIVE" (the old name), the live
field's "(N yards to endzone)" (the football term, as one word) and the unrendered tutorial's
"Welcome to EndZone Simulator!". The plan swaps the three texts (research D1–D3) and adds a guard
test that fails when any of the game's text says "endzone" again (D4). The three existing component
tests that pinned the old texts now assert the new ones.

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`)

**Primary Dependencies**: none new

**Storage**: none

**Testing**: Vitest with Testing Library; the guard reads the game's source files with `node:fs`,
like `game/lib/teamColor/noRawTeamTextColor.test.ts` (RED-67)

**Target Platform**: browser game

**Project Type**: web app (website workspace only)

**Performance Goals**: none

**Constraints**:

- never start dev servers without the owner's ask;
- minimal comments;
- internal names stay (packages, repository, port file, the `endzone-primary` color token,
  identifiers, comments);
- `fieldVisualization.tsx` (256 lines) is already over the 200-line component limit; this change
  edits one word in it and does not refactor it.

**Scale/Scope**: three one-line text changes, one docblock line, three test assertions, one new guard
test

## Constitution Check

| Principle                  | Status                                                                            |
| -------------------------- | --------------------------------------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-69 verbatim; the owner's answers recorded.                              |
| II. Tested rules           | Pass: the guard and the three component tests fail on today's code (research D5). |
| III. Code organization     | Pass: text changes only; one new test file; no refactor.                          |
| IV. Server-authoritative   | Not affected: display text only.                                                  |
| V. Isolated environments   | Pass: no data change.                                                             |

Re-checked after design: no change.

## Project Structure

```text
specs/069-game-brand-name/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/
├── noOldGameName.test.ts                          # D4: new guard
├── components/liveGameUi/
│   ├── broadcastHeader/broadcastHeader.tsx        # D1: "REDZONE BOSS LIVE", docblock
│   ├── broadcastHeader/broadcastHeader.test.tsx   # D1: asserts the new name
│   ├── liveGameBroadcast.test.tsx                 # D1: asserts the new name in the live page
│   ├── fieldVisualization.tsx                     # D2: "yards to end zone"
│   └── fieldVisualization.test.tsx                # D2: asserts the new text
└── lib/tutorial/tutorialContent.ts                # D3: "Welcome to Redzone Boss!"
```

## Complexity Tracking

None.
