# Implementation Plan: The Live Field Shows by Default, and the Game Remembers the Coach's Choice

**Branch**: `lpansarini/red-70-campo-do-jogo-ao-vivo-comeca-escondido` | **Date**: 2026-10-15 |
**Spec**: [spec.md](spec.md)

## Summary

The live page keeps the field's visibility in its own state and starts it hidden, with nothing
saved. The plan starts it from a browser preference that reads "shown" unless the coach hid the
field, and saves the choice each time the eye button toggles it (research D2, D3). Storage errors
fall back to "shown". Tests on the live page and on the preference module fail on today's code
(D4).

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`)

**Primary Dependencies**: none new

**Storage**: the browser's `localStorage`, one key; no database change

**Testing**: Vitest with Testing Library (jsdom's `localStorage`)

**Target Platform**: browser game (rendered only in the browser)

**Project Type**: web app (website workspace only)

**Performance Goals**: none

**Constraints**:

- never start dev servers without the owner's ask;
- minimal comments;
- the hook's return shape and `setShowField(show)` stay as they are.

**Scale/Scope**: one new 20-line module and its test, a few lines in one hook, a test block on the
live page

## Constitution Check

| Principle                  | Status                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------ |
| I. Spec-driven from Linear | Pass: RED-70 verbatim; the owner's answers recorded.                                 |
| II. Tested rules           | Pass: the page and module tests fail on today's code and with each part taken back.  |
| III. Code organization     | Pass: a camelCase module next to its only user; the hook stays under its size limit. |
| IV. Server-authoritative   | Not affected: screen chrome only.                                                    |
| V. Isolated environments   | Pass: no data change.                                                                |

Re-checked after design: no change.

## Project Structure

```text
specs/070-live-field-default/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/hooks/useLiveGameBroadcast/
├── liveFieldPreference.ts            # D2: read and save the choice
├── liveFieldPreference.test.ts       # D4: unknown value, read back
└── useBroadcastUiState.ts            # D2: starts from the preference, saves on toggle

packages/website/game/components/liveGameUi/
└── liveGameBroadcast.test.tsx        # D4: "the live field" block
```

## Complexity Tracking

None.
