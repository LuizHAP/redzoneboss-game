# Implementation Plan: A Quicker Pass on the Field, and the Drive's Trails Fading Behind It

**Branch**: `lpansarini/red-87-passe-mais-rapido-no-campo-e-rastro-das-jogadas-anteriores` |
**Date**: 2026-10-22 | **Spec**: [spec.md](spec.md)

## Summary

Client only, in `packages/website/game`.

- **Timing** (`lib/gamePlay`): `PASS_AIR_MS` 450; `catchRunMs` for a ground segment right after an
  air one (`replayScene.durationOf`); `HIGHLIGHT_REPLAY_MS` 2000; the big word's minimum 900 ms and
  the quarter's end word up to `HIGHLIGHT_REPLAY_MS - 500`.
- **Trails**: `playTrails.nextTrails` decides which highlights stay (same offense and quarter, snaps
  from scrimmage only, at most two); `usePlayTrails` keeps them as `useHighlightSequence`'s replay key
  changes, each keyed by the replay it was shown in so its element (and its opacity transition)
  carries over; `HighlightReplay` draws a `ReplayGhost` per trail under the `ReplayStage`.
- **Shared pieces** taken out of `ReplayStage` so the ghost reuses them: `replayColorsOf`,
  `replayFieldSize` (fallback size, phone scale) and `ReplayShadowFilter`.

## Constitution Check

- Components under 200 lines, one unit per file, no barrels; new folders camelCase.
- Tests: the timings in `replayTimeline`, `replayScene`, `sceneWords` and the replay tests that
  sample times; the trail rule (`playTrails.test.ts`) and the field (`highlightReplay.test.tsx`).
