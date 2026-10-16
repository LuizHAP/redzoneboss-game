# Implementation Plan: The Live Game as a Broadcast

**Branch**: `lpansarini/red-78-nova-tela-do-jogo-ao-vivo-no-formato-de-transmissao-live` | **Date**:
2026-10-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/078-live-broadcast-screen/spec.md`

## Summary

The live game becomes the design's broadcast page: a LIVE strip, a scoreboard bar with timeouts and
possession, the field card with its replay, a caption row that follows the replay with PLAY/PAUSE,
FAST SIM and the speed, a progress bar of the game's time, and under it the play-by-play list, the
current drive and both teams' totals; FINAL crosses the field before the final summary. It replaces
the current screen, keeps the windows that open over it, and works on a phone and in both themes.
Website only: everything it needs is already in the browser (research D1–D11).

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js App Router

**Primary Dependencies**: Tailwind CSS 3, next-themes, the game's team color helpers
(`readableTeamColor`, `useTeamTextColor`, `inkOn`, `fieldColor`)

**Storage**: N/A

**Testing**: Vitest + Testing Library (project `game`); frames with the scratchpad harness (jsdom →
tailwind → headless Chromium); the running game with the owner's ok

**Target Platform**: browsers, 390 px phones to wide screens, light and dark

**Project Type**: web application (`packages/website/game`)

**Performance Goals**: no added work per animation frame; the panels update once per play

**Constraints**: components ≤ 200 lines, services ≤ 150, hooks ≤ 100; no raw team color as text; 4.5:1
contrast in both themes; the server is untouched (Principle IV: the page shows what the server sent)

**Scale/Scope**: one screen; about 10 new components, 4 removed

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                | Check                                                                                                                                                                                                     | Status |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-driven           | RED-78 spec with the issue verbatim and the owner's answers; every task maps to an FR; the removed parts (header buttons, score display, old controls) are the replaced screen (FR-001, owner's answer 1) | PASS   |
| II. Tested rules         | each new part with a test that fails without it (FR-012); drive and tag rules unit-tested; the old screen's tests move to the new parts or go with them                                                   | PASS   |
| III. Code organization   | one component per block, pure helpers for the drive, the tags, the spot, the progress; `tacticalPrompts.tsx` loses `GameControls`                                                                         | PASS   |
| IV. Server-authoritative | no data invented: the caption is the server's description, the drive and the tags are read from the play log                                                                                              | PASS   |
| V. Isolated environments | no migration, local checks only                                                                                                                                                                           | PASS   |

Post-design re-check: unchanged, PASS.

## Project Structure

### Documentation (this feature)

```text
specs/078-live-broadcast-screen/
├── spec.md
├── plan.md          # this file
├── research.md      # D1–D11
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md         # /speckit-tasks
```

### Source Code (packages/website)

```text
app/globals.css                                   # the broadcast's tokens, dark and light (D3)
game/components/liveGameUi/
├── liveGameBroadcast.tsx                          # new composition (D2)
├── broadcastMain/broadcastMain.tsx                # strip, scoreboard, field card, panels, week games
├── broadcastLiveStrip/                            # "● LIVE · WEEK n" (new)
├── broadcastScoreboard/                           # the scoreboard bar (new, D4)
│   └── components/{scoreboardTeam,scoreboardClock}/
├── broadcastFieldCard/                            # field + caption + controls + progress (new, D5)
│   └── components/{playCaption,broadcastControls,gameProgress}/
├── broadcastPanels/                               # the panels' grid (new)
│   └── components/{playByPlayList,driveSummary,teamStatsSummary}/   (D6–D8)
├── fieldVisualization/fieldVisualization.tsx      # takes the sequence instead of the highlights
├── highlightReplay/…                              # FINAL word (D9)
├── broadcastHeader/, scoreDisplay.tsx, gameFieldSection/   # removed (replaced)
└── tacticalPrompts.tsx                            # GameControls removed
game/lib/gamePlay/
├── types.ts                                       # FieldHighlight.caption
├── fieldHighlights.ts, routineHighlight.ts        # the caption on each replay
├── fieldSpot.ts                                   # "ATL 27", from wordLines.ts (D6)
├── playRow.ts                                     # a play-by-play row from a log event (D6, new)
├── currentDrive.ts                                # the drive from the log (D7, new)
└── gameProgress.ts                                # the share of the game played (D5, new)
game/hooks/
├── useLiveGameBroadcast/useBroadcastUiState.ts    # pause without the window; the summary after FINAL
└── useGameKeyboardShortcuts/…                     # M removed
```

**Structure Decision**: website only, in the existing `liveGameUi` tree; logic in pure modules under
`lib/gamePlay` with unit tests, components thin.

## Phases and order

1. **Setup**: record RED-77's T021 (PR #38, b2bb6d36, run 38908689208, finish) in
   `specs/077-live-replay-remaining-design/tasks.md`.
2. **Foundation**: the broadcast's tokens (D3); the highlight sequence lifted out of the field and the
   caption on each replay (D5).
3. **US1 (P1)**: the LIVE strip, the scoreboard bar, the field card (caption, controls, progress), the
   new composition replacing the old parts, phone and light theme; checkpoint with the owner (frames
   next to the design).
4. **US2 (P2)**: the play-by-play list, the drive panel, the team stats panel.
5. **US3 (P3)**: FINAL on the field and the summary after it.
6. **Polish**: gates, the running game with the owner, PR, CI, `/finish-issue RED-78`.

## Complexity Tracking

None.
