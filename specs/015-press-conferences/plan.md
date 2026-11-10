# Implementation Plan: Press conferences

**Branch**: `lpansarini/red-15-coletivas-de-imprensa` | **Date**: 2026-11-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/015-press-conferences/spec.md`

## Summary

When a game of the career's team is recorded, the weekly close (the same transaction that records the
coach's trust in RED-14) expires the pending press question and opens a new one for that game. A new
career gets a before-the-first-game question. The Central shows the pending question as a decision
with four answers by tone; answering is a Server Action that stores the tone and the effect, and the
effect is counted by the job rules: it is added to the trust the next game starts from. The rules
(question kind, effect table, repetition factors) are pure functions in a new `domains/press`; the
texts are data files beside them. Drawn on the Design canvas (v28).

## Technical Context

**Language/Version**: TypeScript (Node, React 19, Next.js App Router)

**Primary Dependencies**: Drizzle ORM over Supabase Postgres, Zod, the league services of RED-14

**Storage**: one new table, `career_press_questions` (new only: constitution V)

**Testing**: Vitest on PGlite for the services, pure unit tests for the rules and the texts, a
simulated season for SC-001/SC-002, Testing Library for the Central block

**Target Platform**: the site's Next app (Server Components and Server Actions)

**Project Type**: monorepo web app (`packages/league`, `packages/website`)

**Performance Goals**: the Central reads the question in one query (SC-004)

**Constraints**: deterministic (the wording chosen by a hash of the question id), idempotent per game,
named constants, texts apart from the rules

**Scale/Scope**: 1 block (+ phone), 1 table, ~10 league files, 3 events, 1 server action

## Constitution Check

- **I Spec-driven from Linear**: spec, branch and issue match; artboards drawn first. Pass.
- **II Tested rules**: effect, repetition and the choice of kind are pure functions tested in bands. Pass.
- **III Code organization**: camelCase, no index files, types apart, files under 150 lines. Pass.
- **IV Server-authoritative, deterministic**: the server picks the question and applies the answer; the
  wording is a hash of the id. Pass.
- **V Isolated environments, versioned data**: a new table only; the previous release ignores it. Pass.
- **VI Measured features**: three events, one feature entry and charts. Pass.

## Project Structure

```text
specs/015-press-conferences/{plan,research,data-model,quickstart,tasks}.md, contracts/press.md
packages/
├── database/src/schema/careerPress.ts
├── shared/src/types/press.ts
├── league/src/
│   ├── domains/press/
│   │   ├── pressThresholds/pressThresholds.ts   # effect table, repetition factors, blowout, streak
│   │   ├── pressKind/pressKind.ts               # a game -> a kind
│   │   ├── pressEffect/pressEffect.ts           # kind + tone + recent tones -> deltas, factor
│   │   ├── pressTexts/pressTexts.ts             # questions and answers by kind and tone (data)
│   │   └── buildPressQuestion/buildPressQuestion.ts  # kind + facts + id -> the text and four answers
│   ├── repositories/press/pressRows.ts
│   └── services/press/
│       ├── openPressQuestion.ts   # expires the pending one, opens a new one
│       ├── recordWeekPress.ts     # the weekly close calls it
│       ├── loadPressQuestion.ts   # the Central's view
│       └── answerPressQuestion.ts # the Server Action's league side
└── website/game/{components/hq/pressBlock, server/actions/answerPress.ts, lib/press}
```

## Phases

Phase 0 [research.md](research.md); Phase 1 [data-model.md](data-model.md),
[contracts/press.md](contracts/press.md), [quickstart.md](quickstart.md).

## Post-design Constitution Check

Unchanged. The only cost added to existing paths is one more read on the Central and two small writes
in the weekly close.
