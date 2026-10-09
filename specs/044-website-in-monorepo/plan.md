# Implementation Plan: The Website in This Repository

**Branch**: `lpansarini/red-44-trazer-o-website-para-este-repo-e-ficar-com-um-repo-so` | **Date**:
2026-10-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/044-website-in-monorepo/spec.md`

## Summary

The redzoneboss.com landing page moves from `endzone-manager/website` into `packages/website` as
the `@endzone/website` workspace, with its dependencies pinned and isolated, the repository's lint,
format and naming rules, a development guard that keeps it off the real Supabase, CI coverage and
a Vercel configuration. The user then points the existing Vercel project at this repository.

## Technical Context

**Language/Version**: TypeScript 5.9 on Node 24; Next.js 16.1.1 with React 19.2.3

**Primary Dependencies**: Next.js App Router, Supabase JS, Tailwind 3, Radix, PostHog

**Storage**: the existing `newsletter_signups` table (no change)

**Testing**: Vitest for the guard; the quickstart signs up against the local Supabase

**Target Platform**: Vercel (redzoneboss.com); local development on port 3000

**Project Type**: adding a Next.js workspace to the monorepo

**Constraints**:

- no visible change to the site (FR-001);
- no lint exemption for its files (FR-005);
- development never reaches the real project (constitution V).

**Scale/Scope**: about 50 files moved, renamed and lint-fixed; 3 new files; root config and docs

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                               | Result |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear   | Spec from RED-44 with the issue verbatim; Linear's branch name; every change maps to an FR          | Pass   |
| II. Tested Rules             | The development guard gets a test; the signup is checked end to end against the local Supabase      | Pass   |
| III. Code Organization       | Style guide applied, with the App Router names listed as an exception; `SignupForm` split under 200 | Pass   |
| IV. Deterministic simulation | Untouched                                                                                           | Pass   |
| V. Isolated environments     | The site refuses non-local Supabase settings in development                                         | Pass   |
| Quality gates                | `yarn test`, `yarn typecheck`, frontend `tsc`, `yarn lint`, `yarn prettier --check .`, `yarn build` | Pass   |

## Project Structure

### Documentation (this feature)

```text
specs/044-website-in-monorepo/
├── plan.md        # This file
├── research.md    # R1–R7
├── data-model.md  # No data changes
├── quickstart.md  # Validation steps
└── tasks.md       # /speckit-tasks
```

### Source Code (repository root)

```text
packages/website/                      # @endzone/website (FR-001)
├── package.json                       # pinned versions, hoistingLimits, scripts (FR-002, FR-004)
├── next.config.ts                     # root env files, dev guard, monorepo root (FR-003)
├── vercel.json                        # FR-008
├── app/                               # App Router (names kept, style guide exception)
├── components/<name>/<name>.tsx       # renamed (FR-006); signupForm split
├── components/ui/<name>/<name>.tsx    # renamed like the game's primitives (FR-006)
├── lib/assertLocalSupabase.ts         # + test (FR-003)
├── lib/i18nContext.tsx, lib/rateLimit.ts  # renamed (FR-006)
├── docs/, public/                     # moved as they are
└── README.md                          # yarn commands (FR-009)
eslint.config.mjs                      # ignore .next; React rules for the site (FR-005)
package.json                           # dev, dev:website, build:website, test:website (FR-004)
.github/workflows/ci.yml               # test matrix + @endzone/website (FR-007)
.env.example                           # NEXT_PUBLIC_SUPABASE_* (FR-003)
docs/STYLE_GUIDE.md                    # App Router exception (FR-006)
README.md, CLAUDE.md                   # the site and its Vercel switch (FR-008, FR-009)
yarn.lock                              # FR-002
```

**Structure Decision**: the site keeps Next's own layout (`app/`, `components/`, `lib/`) inside its
workspace; only names change.

## Complexity Tracking

No violations.
