# Implementation Plan: One Version of Each Library

**Branch**: `lpansarini/red-47-uma-versao-de-cada-biblioteca-no-monorepo-jogo-para-react-19` |
**Date**: 2026-10-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/047-single-library-versions/spec.md`

## Summary

Every workspace pins the six libraries of the issue at the website's version: React and React DOM
19.2.3 with their types, zod 4.3.5, tailwind-merge 3.4.0, lucide-react 0.511.0, supabase-js 2.90.1
and the Radix slot 1.2.4. The website loses `hoistingLimits` and installs from the shared tree.

A probe on 2026-10-09 (all bumps applied, every gate run, then reverted; [research.md](research.md))
sized the work:

- React 19 breaks only type declarations in 12 frontend test files; the game's 885 tests pass
  unchanged and no dependency of the game needs another version.
- zod 4 drops the shared schemas' `errorMap` option and `ZodError.errors`, and fills defaults
  inside `.partial()`. Three fixes restore the zod 3 results. Parity tests, committed green on
  zod 3 before the bump, hold the schemas to them (FR-004 and the exceptions the user accepted).
- tailwind-merge 3 merges three class groups differently. No class list the game renders
  changes, so `cn()` stays as it is.
- lucide-react 0.511 redraws the Filter icon. The user accepted the new drawing.

## Technical Context

**Language/Version**: TypeScript 5.9 on Node 24, Yarn 4.17.1 (`nodeLinker: node-modules`)

**Primary Dependencies**: React 18.3.1 → 19.2.3 (frontend), zod 3.25.76 → 4.3.5 (shared),
tailwind-merge 2.6.0 → 3.4.0, lucide-react 0.468.0 → 0.511.0, supabase-js 2.89.0 → 2.90.1,
`@radix-ui/react-slot` 1.2.3 → 1.2.4; Vite 6, TanStack Router 1.143, Radix, Tailwind 3.4, Next 16
(website, unchanged)

**Storage**: none touched

**Testing**: Vitest in every workspace; new parity tests for the shared schemas (research R5); the
browser walkthrough of the game and a local newsletter signup (quickstart)

**Target Platform**: browser (game, website), Node (backend)

**Project Type**: dependency upgrade across a Yarn workspaces monorepo

**Constraints**:

- no visible or behavioral change for players and visitors (FR-003, FR-005);
- the shared schemas accept, reject and return as on zod 3 and keep their own messages, with the
  exceptions in the spec's Clarifications (FR-004);
- no test assertion loosened, no lint exemption added (FR-006);
- the `yarn dev` servers are the user's; an agent never starts them (constitution, quality gates).

**Scale/Scope**: 4 manifests and the lockfile; 5 changed and 1 new file in `packages/shared/src`;
4 new test files; 12 frontend test files (types only); 2 docs

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                                          | Result |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear   | Spec from RED-47 with the issue verbatim; Linear's branch name; every hunk maps to FR-001…FR-006               | Pass   |
| II. Tested Rules             | No game rule changes; the parity tests are green on zod 3 before the bump and unchanged after it (FR-004)      | Pass   |
| III. Code Organization       | One builder file and one test per schema file, camelCase, no barrel; no component or service added             | Pass   |
| IV. Deterministic simulation | Untouched (the backend uses the shared package for types and constants only, R4)                               | Pass   |
| V. Isolated environments     | The walkthrough and the signup run against the local Supabase only                                             | Pass   |
| Quality gates                | `yarn test`, `yarn typecheck`, frontend `npx tsc --noEmit -p .`, `yarn lint`, `yarn prettier --check .`, build | Pass   |

Re-checked after Phase 1: the only runtime code it changes is in `packages/shared`, and the spec
records the user's decisions on the Filter icon, the zod exceptions and third-party copies before
any code. Still Pass.

## Project Structure

### Documentation (this feature)

```text
specs/047-single-library-versions/
├── plan.md        # This file
├── research.md    # R1–R8, from the probe of 2026-10-09
├── data-model.md  # No data changes; the schema outputs stay as they are
├── quickstart.md  # Validation steps
└── tasks.md       # /speckit-tasks
```

No `contracts/`: the change adds no interface. The shared schemas have no caller outside
`packages/shared` (R4), so the parity tests pin their behavior instead.

### Source Code (repository root)

```text
packages/frontend/package.json            # React, types, tailwind-merge, lucide, supabase-js, slot (FR-001)
packages/backend/package.json             # supabase-js (FR-001)
packages/shared/package.json              # zod 4.3.5 (FR-001)
packages/website/package.json             # hoistingLimits removed (FR-002)
yarn.lock                                 # FR-001, FR-002
packages/shared/src/schemas/
├── {team,player,game,user}.test.ts       # new, committed on zod 3 first (FR-004)
├── game.ts, player.ts, team.ts, user.ts  # errorMap → error; update schemas without defaults (FR-004)
└── partialWithoutDefaults.ts             # new builder (FR-004)
packages/shared/src/utils/validation.ts   # .issues, validatePartial without defaults (FR-004)
packages/frontend/src/routes/*.test.tsx   # 11 files: import type { JSX } (FR-003, types only)
packages/frontend/src/components/ui/input/input.test.tsx  # ref typing (FR-003, types only)
README.md, CLAUDE.md                      # React 19; the website on the shared tree (FR-001, FR-002)
```

**Structure Decision**: no new folders. Each parity test sits next to the schema file it pins.

## Complexity Tracking

No violations.
