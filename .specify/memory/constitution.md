<!--
Sync Impact Report
- Version change: 1.1.0 → 1.1.1 (PATCH: Development Workflow step 7 says where the pull request's
  title and body come from; the owner asked on 2026-11-26 that the PR "sempre pegar o título da
  task e o que foi feito", as in synchr core)
- Modified principles: none
- Added principles: none
- Modified sections: Development Workflow (step 7)
- Sections removed: none
- Templates: .github/PULL_REQUEST_TEMPLATE.md rewritten (What changed, How it was tested,
  Migrations); spec, plan and tasks templates need no change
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
- no `index` files, except Next's App Router files under `app/**` (`page.tsx`, `layout.tsx`,
  `route.ts`) and the published package entrypoints;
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

### VI. Measured Features

- Every feature MUST ship the analytics that tell the owner it is used and liked: its events in
  `packages/website/lib/analytics/eventCatalog.ts` (and its parts in `featureCatalog.ts`), sent only
  through `trackEvent` (browser) or `captureServerEvent` (server), and its chart changes in
  `packages/website/lib/analytics/dashboards/`.
- Every spec MUST fill its Measurement section; a feature that needs no measurement says why there.
- Events about an account carry its id, never its email. Funnel and outcome events are sent by the
  server, so a blocked browser cannot drop them.
- After the merge, `/sync-dashboards` MUST bring Redzone's PostHog in line with the declared
  dashboards.

Rationale: the game is in a closed beta and the owner decides what to build next from how people
play; a feature nobody can measure cannot be judged.

## Quality Gates

Before a pull request is opened, all of these MUST pass:

- the full test suite of every touched workspace;
- `yarn typecheck`, whose website check covers the game's test files;
- `yarn lint` and `yarn prettier --check .`;
- for UI changes, a check in the running app at `localhost:3000/play`. The site app and backend
  dev servers are always running, so they MUST NOT be started by an agent.

## Development Workflow

1. A new idea becomes a Linear issue in the backlog.
2. `/start-issue RED-n` creates the branch and runs `/speckit-specify` with the issue verbatim.
3. Optionally, `/speckit-clarify` resolves open questions in the spec.
4. `/speckit-plan`, then `/speckit-tasks`.
5. Optionally, `/speckit-analyze` checks that spec, plan and tasks agree.
6. `/speckit-implement` builds it.
7. The pull request is titled `RED-n: <the Linear issue's title, verbatim>`, so the Linear GitHub
   integration links it, and its body follows `.github/PULL_REQUEST_TEMPLATE.md`: What changed,
   How it was tested, Migrations.
8. On merge into `main`, CI applies pending migrations to the real project.
9. `/finish-issue RED-n` confirms the spec holds the original issue text, then deletes the Linear
   issue; when the merge changed the analytics, it runs `/sync-dashboards`.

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

**Version**: 1.1.1 | **Ratified**: 2026-10-06 | **Last Amended**: 2026-11-26
