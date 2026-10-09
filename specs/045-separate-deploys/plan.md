# Implementation Plan: Separate Frontend and Backend Deploys

**Branch**: `lpansarini/red-45-rodar-e-publicar-o-frontend-e-o-backend-separados` | **Date**:
2026-10-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/045-separate-deploys/spec.md`

## Summary

The backend build becomes one bundled `dist/server.js` that plain Node starts, with the shared code
inside and a type check before it. Requests without an `Origin` pass the cross-origin check, so a
host's health check works. The frontend gets its Vercel configuration, and the README explains how
to run and publish each side alone.

## Technical Context

**Language/Version**: TypeScript 5 on Node 24

**Primary Dependencies**: esbuild 0.27.7 (new backend devDependency), Express `cors`, Vite 6

**Storage**: N/A

**Testing**: Vitest in the backend workspace; the quickstart starts the bundle for real

**Target Platform**: Vercel (frontend), any Node 24 host (backend)

**Project Type**: build and deploy configuration of a web application monorepo

**Performance Goals**: none beyond a plain-Node start

**Constraints**:

- the real project is never reached from this machine: the local production start sets local
  values in the shell (constitution V, research R2);
- the type check that `yarn build` gave CI stays (research R1).

**Scale/Scope**: 4 new files in the backend, 1 Vercel file, about 6 edits

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                                    | Result |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear   | Spec from RED-45 with the issue verbatim; Linear's branch name; every planned change maps to an FR       | Pass   |
| II. Tested Rules             | The two bugs (unstartable build, missing-origin refusal) get tests that fail before the fix              | Pass   |
| III. Code Organization       | `src/bundle/` and `config/corsOrigin.ts` in camelCase, one responsibility each; `server.ts` gets shorter | Pass   |
| IV. Deterministic simulation | Untouched                                                                                                | Pass   |
| V. Isolated environments     | The local production start sets local values in the shell; no migration                                  | Pass   |
| Quality gates                | `yarn test`, `yarn typecheck`, frontend `tsc`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`  | Pass   |

## Project Structure

### Documentation (this feature)

```text
specs/045-separate-deploys/
├── plan.md        # This file
├── research.md    # R1–R5
├── data-model.md  # No data changes
├── quickstart.md  # Validation steps
└── tasks.md       # /speckit-tasks
```

### Source Code (repository root)

```text
packages/backend/
├── package.json                       # build = tsc --noEmit + bundle; − postbuild; + esbuild (FR-001)
├── scripts/copy-dist.js               # removed (FR-001)
└── src/
    ├── bundle/
    │   ├── bundleServer.ts            # esbuild config: shared bundled, dependencies external (FR-001)
    │   ├── bundleServer.test.ts
    │   └── writeServerBundle.ts       # the command yarn build runs (FR-001)
    ├── config/
    │   ├── corsOrigin.ts              # moved out of server.ts; no Origin passes (FR-003)
    │   ├── corsOrigin.test.ts
    │   ├── loadEnvironment.ts         # repository root from the backend's package.json (FR-002)
    │   └── loadEnvironment.test.ts
    └── server.ts                      # uses corsOrigin (FR-003)
packages/frontend/vercel.json          # install, build, output, SPA rewrite (FR-004)
README.md                              # running and publishing each side, their variables (FR-007)
yarn.lock                              # esbuild as a direct backend devDependency
```

**Structure Decision**: the build logic sits in `src/bundle/` so Vitest finds its test and `tsx`
runs it, like `db/referenceData/` does for the data exports. Not `src/build/`: the root `.gitignore`
ignores every `build/` folder.

## Complexity Tracking

No violations.
