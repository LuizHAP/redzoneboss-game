# Research: One Version of Each Library

Checked on 2026-10-09 at `a1cfb68`. Every target version was applied in the RED-47 worktree, every
gate was run, and the worktree was restored. The zod and class-merge comparisons ran on copies of
both versions of each library, outside the repository.

## R1. Versions

- **Decision**: each library gets one exact version, the website's, in every manifest that lists
  it. The repository saves exact versions (`defaultSemverRangePrefix: ''`), and the website already
  pins them that way.

| Library                 | Before (resolved)    | After   | Manifests                  |
| ----------------------- | -------------------- | ------- | -------------------------- |
| `react`, `react-dom`    | 18.3.1 (`^18.3.1`)   | 19.2.3  | frontend, website          |
| `@types/react`          | 18.3.27 (`^18.3.12`) | 19.2.8  | frontend, website          |
| `@types/react-dom`      | 18.3.7 (`^18.3.1`)   | 19.2.3  | frontend, website          |
| `zod`                   | 3.25.76 (`^3.23.8`)  | 4.3.5   | shared, website            |
| `tailwind-merge`        | 2.6.0 (`^2.2.0`)     | 3.4.0   | frontend, website          |
| `lucide-react`          | 0.468.0 (`^0.468.0`) | 0.511.0 | frontend, website          |
| `@supabase/supabase-js` | 2.89.0 (`^2.45.0`)   | 2.90.1  | frontend, backend, website |
| `@radix-ui/react-slot`  | 1.2.3 (`^1.0.2`)     | 1.2.4   | frontend, website          |

- **Out of scope**: libraries outside the issue's table, even where the website pins them apart
  (`@types/node` 20.19.29 against `^20.10.6`, which resolves to 20.19.27).

## R2. One tree

- **Findings**: without `installConfig.hoistingLimits`, `yarn install` puts the website on the
  root tree. Its folder went from 524 MB to 16 MB, which is Yarn's ordinary nesting of conflicting
  versions (`vite`, `vitest` and `esbuild` because the backend pins esbuild 0.27.7; `@types/node`),
  as `packages/frontend` and `packages/backend` already nest ESLint 8. React, React DOM, Next and
  zod resolve from the root. The website's type check, its 7 tests and `next build` pass.
- **Third-party copies, kept** (spec Clarifications): zod 3.25.76 for
  `@tanstack/router-generator`, `@tanstack/router-plugin` and `eslint-plugin-react-hooks` (build
  and lint tools); `@radix-ui/react-slot` 1.2.3 inside Radix dialog, select, menu, collection and
  primitive 2.1.3, which the website's own tree already has.
- The install warnings are the same as before (`nuqs` at the root without React, commitlint and
  TanStack devtools peers); none is about React or zod.

## R3. React 19 in the game

- **Findings**: every dependency of the game already accepts React 19 (Radix primitives,
  TanStack Router 1.143, Testing Library 16.3.1, lucide-react, `nuqs`). The game uses none of
  React 19's removed APIs (`ReactDOM.render`, `defaultProps` on functions, string refs,
  `react-dom/test-utils`, `findDOMNode`).
- On React 19 the 885 frontend tests pass unchanged, with the same console warnings as on
  React 18. `vite build` passes.
- What breaks is in types, in test files only (17 errors; `tsc -b` in the frontend build checks
  them too):
  - 11 route tests use the global `JSX.Element`, which `@types/react` 19 removes:
    `routes/{dashboard,dashboardStates,franchise,game.$gameId,index,login,profile,roster,schedule,signup,standings}.test.tsx`;
  - `components/ui/input/input.test.tsx:215` declares `React.RefObject<HTMLInputElement>`, while
    `createRef` now returns `RefObject<HTMLInputElement | null>`. That breaks the type check and
    trips `strict-boolean-expressions` at line 222, the only lint error of the probe.
- **Decision**: `import type { JSX } from 'react'` in the 11 route tests, so the annotations stay
  the same; `React.RefObject<HTMLInputElement | null>` in `input.test.tsx`. No runtime code
  changes and no assertion changes.

## R4. Who uses the shared schemas

- **Findings**: nothing outside `packages/shared` parses with its zod schemas or calls
  `utils/validation.ts`. The backend imports types (`Player`, `Team`, `PositionValue`) and the
  frontend imports constants, types and utilities. The schemas are checked only by the TypeScript
  of the workspaces that import the package root (the backend's type check and build fail on
  them in the probe) and by `validation.test.ts`.
- **Consequence**: no screen or API response shows a zod message today. That is why zod's own
  default texts are left to zod 4 (FR-004).

## R5. zod 4 in `packages/shared`

The comparison parsed 113,809 cases (38 schemas, every field with 190 mutations, refine trips,
update cases and every `validation.ts` function) under 3.25.76 and 4.3.5.

**Must change** (otherwise FR-004 breaks):

1. **`errorMap` is ignored.** zod 4 drops the option at runtime and rejects it in the types
   (11 × TS2769). The 11 enum messages (`'Invalid position'`, `'Conference must be AFC or NFC'`
   and the rest) would turn into zod's default text. Fix: `{ error: '<same text>' }`
   (`game.ts:52,113,169`, `player.ts:51`, `team.ts:35,38,64,67`, `user.ts:53,57,60`).
2. **`ZodError.errors` is gone.** `validate` and `getValidationErrors` throw (8 failing tests
   in `validation.test.ts`). Fix: `.issues` (`validation.ts:32,98`).
3. **`.default()` fills in under `.partial()`.** On zod 4, `updatePlayerStatsSchema`,
   `updateTeamGameStatsSchema` and `validatePartial` return every missing stat as 0, so an update
   would zero the stats it did not send. Fix: a `partialWithoutDefaults(schema)` builder in
   `schemas/partialWithoutDefaults.ts`. It removes each field's default and then makes the object
   partial. The two update schemas and `validatePartial` use it, and `validatePartial`'s return
   type follows (TS2322 at `validation.ts:120`).

All three were applied to a zod 4 copy and rerun against the full corpus. No custom message was
lost, no ordinary input flipped between accept and reject, no output changed, and there were no
runtime or TypeScript errors.

**Kept as zod 4 does it** (spec Clarifications):

- zod's own texts (`Required` → `Invalid input: expected string, received undefined`;
  `Number must be greater than or equal to 0` → `Too small: expected number to be >=0`) and
  codes (`invalid_enum_value` → `invalid_value`, `invalid_string` → `invalid_format`). The
  existing tests assert only `too_small`, which zod 4 keeps.
- `.int()`: integers above 2^53 are rejected, and a float reports only the integer error.
- `.url()`: the value is trimmed, so a URL padded with non-breaking spaces passes.
- Inputs JSON cannot carry: ±Infinity is rejected, and a `Date` passes the all-optional update
  schemas.
- The same as zod 3: `.email()` on 37 addresses, `.url()` on 41 inputs, `.datetime()` on 29
  strings, and object `.refine` running after a field fails with a non-type error.

**Parity test, written first**: one test file per schema file
(`schemas/{team,player,game,user}.test.ts`). Each has a valid fixture per schema and a table of
JSON-reachable cases: every field missing, null, of the wrong type, empty, below and above its
limits, a bad enum, regex, email, URL or datetime, every refine trip, and the update schemas with
partial input. Each case asserts acceptance, the returned data, and, where the schema writes its
own message, that exact text. Where the message is zod's own, the case asserts only the rejection
and the field. The accepted differences above stay out of the table.

The tests are committed on zod 3, green, before the bump, and they pass on zod 4 without an edit.
With fix 3 reverted, the update-schema cases fail on zod 4 by returning zeros.

- **Alternatives rejected**:
  - a global error map with zod 3's texts, and `integer()`/`urlString()` helpers at 77 call
    sites: full parity, but a lot of code written only to imitate the old version (spec
    Clarifications);
  - a golden snapshot of the whole corpus: it would freeze zod's own texts and codes, which FR-004
    lets change.

## R6. Class merging and icons in the game

- **tailwind-merge 3** targets Tailwind 4, and the game stays on Tailwind 3.4. `cn()`
  (`lib/utils.ts:8`) is a plain `twMerge(clsx(...))`.
  - The 822 class tokens of the game were compared alone and in all 674,862 ordered pairs. 660
    pairs merge differently, in three groups: `bg-gradient-to-*` (v3 treats it as a background
    color), `hover:border-opacity-80` (v3 treats it as a border color) and a bare `outline`.
  - Then 452 real merge inputs were built: every `cn`/`cva` call, every variant and size, and every
    caller that passes `className` through. None of them renders a different class list.
  - **Decision**: no merge config, because nothing in the game changes. A config that restores v2
    on all three groups was verified and rejected as code with no effect.
- **lucide-react 0.511**:
  - The game imports 72 icons, and all of them exist in 0.511.
  - **Filter** becomes an alias of **Funnel** and is drawn with rounded corners
    (`playByPlayCommentary.tsx:92,118`, `rosterFilters.tsx:159`, `gameRecords.tsx:151`). The new
    drawing is accepted (spec Clarifications), and its class changes from `lucide-filter` to
    `lucide-funnel`.
  - LogOut, Tv, Maximize2, TrendingUp, TrendingDown, Search and Users get rewritten markup with the
    same shape.
  - Icons without a label now get `aria-hidden="true"`, and Volume2 and Maximize2 get an extra
    class. The tests select on `lucide-x`, `lucide-volume2`, `lucide-maximize2`, `lucide-volume-x`,
    `lucide-sun`, `lucide-moon`, `lucide-monitor` and `lucide-trending-up`, and all of them still
    match. No test or CSS selects `lucide-filter` or `aria-hidden`.

## R7. Smaller bumps

- `@supabase/supabase-js` 2.89.0 → 2.90.1 and `@radix-ui/react-slot` 1.2.3 → 1.2.4 are minor
  releases. Type checks and tests pass on them in the frontend, backend and website.

## R8. Gates seen in the probe

| Gate             | With the bumps, before the fixes                                                              |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `yarn install`   | passes                                                                                        |
| `yarn typecheck` | shared 15 errors (R5); backend the same 15 through shared; frontend 17 (R3); website 0        |
| `yarn lint`      | 1 error (R3, `input.test.tsx:222`)                                                            |
| tests            | frontend 885/885, website 7/7, shared 8 failing (R5), backend 1445 passed with 2 known flakes |
| build            | website and `vite build` pass; frontend `tsc -b` and backend fail on the errors above         |

- The backend failures were "keeps QB sneaks for short yardage" (about 1 run in 30 on `main`) and
  the `matchEngine` "No possession established" sweep, which hit its 30 s timeout under load. Both
  flake on `main` too and have nothing to do with these libraries; the backend uses zod only
  through shared's types.
- **Docs that name the old setup**: `README.md:5` (React 18), `README.md:112` and
  `CLAUDE.md:100,169-170` (React 18, and the website's own `node_modules` with `hoistingLimits`).
