# Implementation Plan: TURNOVER ON DOWNS across the field

**Branch**: `lpansarini/red-108-campo-faixa-de-turnover-on-downs` | **Date**: 2026-11-24 | **Spec**:
[spec.md](spec.md)

## Summary

The field already gets a `turnover_on_downs` highlight from the server (`shared/src/utils/playHighlight.ts`).
`bigWordOf` gives it the word TURNOVER ON DOWNS in the defense's colors, and `wordLineOf` the line
"<defense> · BALL AT <spot>". The ball-only replay (`replayScene`) and the field with players
(`sketchBigWord`, RED-106) both draw a highlight's big word, so nothing else changes.

## Technical Context

TypeScript, React 19, Vitest. Two files in `packages/website/game/lib/gamePlay/`. No server, database
or analytics change.

## Constitution Check

I: FR-001 to FR-003 map to the tasks. II: the word and the field tests fail without the change. III,
IV, V: untouched. VI: no new event, as the spec's Measurement says.

No violation.
