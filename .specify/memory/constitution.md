<!--
Sync Impact Report
- Version change: template (unversioned) → 1.0.0
- Principles defined:
  I. Spec-Driven from Linear
  II. Tested Rules (NON-NEGOTIABLE)
  III. Code Organization
  IV. Server-Authoritative, Deterministic Simulation
  V. Isolated Environments and Versioned Data
- Sections added: Quality Gates, Development Workflow, Governance
- Sections removed: none
- Templates checked: plan-template.md (Constitution Check reads this file at runtime),
  spec-template.md (project override in .specify/templates/overrides/ adds the Linear header and
  Original Issue section required by Principle I), tasks-template.md (no change needed)
- Deferred TODOs: none
-->

# Endzone Simulator Constitution

## Core Principles

### I. Spec-Driven from Linear

- Linear holds only future work: the backlog and the roadmap.
- Work MUST start from a Linear issue picked with `/start-issue RED-n`. That skill creates the git
  branch with Linear's branch name and the spec folder `specs/NNN-slug`, where `NNN` is the Linear
  issue number zero-padded to three digits (`RED-12` → `specs/012-slug`).
- The spec's **Original Issue** section MUST copy the issue verbatim: title, description,
  project, milestone, labels and any comments that changed the scope.
- `/finish-issue` deletes the Linear issue once the work merges into `main`. From then on the spec
  folder is the only record of what was asked, which is why the copy is mandatory.
- Build only what the spec states. Anything needed but absent is a question for the spec, not
  code. A scope change amends the spec before the code changes.
- Every hunk in a diff MUST map to a functional requirement or a task. No opportunistic
  refactors, renames or formatting sweeps.

### II. Tested Rules (NON-NEGOTIABLE)

- Every simulation or game rule MUST ship with a test.
- Statistical outputs (yards, scores, rates) MUST be asserted as NFL reference bands over large
  samples, never as exact values.
- Every bug fix MUST ship with a test that reproduces the original failure. The test MUST be
  shown to fail with the fix reverted and pass with it applied.
- Tests assert what the user sees or what is persisted, not intermediate state.
- Before committing, the full test suite (`yarn test`) of every touched workspace MUST pass.
- The `.husky/pre-push` gate MUST NOT be bypassed unless the user explicitly asks.

Rationale: the engine is probabilistic, so an untested rule drifts unnoticed and an exact
assertion breaks on harmless reseeding.

### III. Code Organization

Code MUST follow `docs/STYLE_GUIDE.md`:

- folders are `camelCase`, and files are `camelCase` and named for what they do;
- no `index` files, except TanStack Router route files and the published package entrypoints;
- no barrel re-exports;
- size limits: components 200 lines, services 150, hooks 100;
- types live in their own file;
- one responsibility per file and function.

Comments explain only a non-obvious _why_. They never narrate a change or cite issues, tasks or
review rounds; that history belongs in commit messages and specs.

### IV. Server-Authoritative, Deterministic Simulation

- The backend engine decides all game state, using seeded RNG so a game can be replayed from its
  seed.
- The client renders what the server decided and MUST NOT invent or fill in plays. A failed
  request pauses the game with a retry, never with a made-up play.
- Field position is offense-relative: 0 is the offense's own goal line and 100 the opponent's.

### V. Isolated Environments and Versioned Data

- Local development and manual tests MUST run only against a local Supabase (Auth and Postgres
  via `supabase start`).
- The real Supabase project MUST NOT be reached from a developer machine. A development guard
  refuses to boot with a non-local `SUPABASE_URL` or `DATABASE_URL`.
- Schema changes are versioned migrations, generated from the Drizzle schema into
  `supabase/migrations`.
- Migrations reach the real project only through CI, on push to `main`.
- An applied migration is never edited; every change is a new migration.
- Removing a column or table takes two releases: the code stops using it, and a later migration
  drops it.

Transition: moving from SQLite to Supabase Postgres is the first planned feature. Until it lands,
the SQLite database is local-only by construction.

## Quality Gates

Before a pull request is opened, all of these MUST pass:

- the full test suite of every touched workspace;
- `yarn typecheck`, plus `npx tsc --noEmit -p .` in `packages/frontend`, because
  `yarn typecheck` skips the frontend test files;
- `yarn lint` and `yarn prettier --check .`;
- for UI changes, a check in the running app at `localhost:5173`. The frontend and backend dev
  servers are always running, so they MUST NOT be started by an agent.

## Development Workflow

1. A new idea becomes a Linear issue in the backlog.
2. `/start-issue RED-n` creates the branch and runs `/speckit-specify` with the issue verbatim.
3. Optionally, `/speckit-clarify` resolves open questions in the spec.
4. `/speckit-plan`, then `/speckit-tasks`.
5. Optionally, `/speckit-analyze` checks that spec, plan and tasks agree.
6. `/speckit-implement` builds it.
7. The pull request is titled `RED-n: <title>`, so the Linear GitHub integration links it.
8. On merge into `main`, CI applies pending migrations to the real project.
9. `/finish-issue RED-n` confirms the spec holds the original issue text, then deletes the Linear
   issue.

## Governance

- This constitution supersedes ad-hoc practice.
- `CLAUDE.md` and `docs/STYLE_GUIDE.md` remain the detailed references and MUST NOT contradict
  it.
- Amendments go through `/speckit-constitution` with a semantic version bump and a Sync Impact
  Report:
  - MAJOR removes or redefines a principle;
  - MINOR adds a principle or section, or materially expands one;
  - PATCH clarifies wording.
- Every plan's Constitution Check and every review MUST verify compliance. A justified
  deviation is recorded in the plan's Complexity Tracking table.

**Version**: 1.0.0 | **Ratified**: 2026-10-06 | **Last Amended**: 2026-10-06
