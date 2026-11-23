# Implementation Plan: Goal-line defense and replay after a touchdown

**Branch**: `lpansarini/red-106-campo-com-jogadores-defesa-na-linha-de` | **Date**: 2026-11-21 | **Spec**:
[spec.md](spec.md)

## Summary

Two fixes to RED-21's field with players. The sketch scales down the depth of the defense's slots when
the line of scrimmage is close to the end line, so every defender lines up at least a yard short of
it. The browser keeps the last play it drew with players and replays it, on the side it was played
on, while tries, kickoffs and kicks are on the field.

## Technical Context

TypeScript, React 19, Vitest. No server contract, database or analytics change. Files:
`packages/league/src/domains/playSketch/fieldStarters.ts` (defense depth),
`packages/website/game/components/liveGameUi/broadcastFieldCard/useSketchReplay.ts` (the last play
with players) and `fieldVisualization` (draw the replayed play when the field shows another).

## Constitution Check

- I: both changes map to FR-001 to FR-004. II: each ships with a test shown to fail without it.
  III: files stay under the limits. IV: the browser replays only a sketch the server sent. V: no
  migration. VI: no new event (spec's Measurement).

No violation.

## Design

- `placePlayers` takes the end line room: a defensive slot's `dx` is scaled by
  `min(1, (110 - los - 1) / deepest dx)`, so the deepest defender stands a yard short of the end line
  and the others keep their spacing; offense slots are unchanged. The end line stays at `MAX_X` for
  every key, as today.
- `useSketchReplay` keeps the most recent highlight with a sketch (with its `offenseIsHome` and
  `quarter`) and offers Replay while one is kept; a replay passes that highlight to
  `FieldVisualization`, which draws it with `FieldPlayers` for the replay's length and then shows the
  current highlight again.

## Project Structure

```text
specs/106-field-goal-line-replay/{spec.md,plan.md,tasks.md,checklists/requirements.md}
packages/league/src/domains/playSketch/{fieldStarters.ts,fieldStarters.test.ts,sketchPlay.test.ts}
packages/website/game/components/liveGameUi/{broadcastFieldCard,fieldVisualization}
```
