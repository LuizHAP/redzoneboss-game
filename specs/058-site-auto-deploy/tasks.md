---
description: 'Tasks for publishing the site after a green main'
---

# Tasks: The Site Goes Live by Itself After a Green Merge

**Input**: Design documents from `specs/058-site-auto-deploy/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: the live check ships with a Vitest test written first (plan, Constitution Check II).
The deploy script and the workflow are validated with dry runs and the first real publish
(quickstart).

**Rules for every task**:

- Run from `.worktrees/red-58`.
- The agent never runs a production deploy: no `vercel deploy` without `--dry-run`, and no merge.
- Judge gates by exit code through `rtk proxy`.
- Keep comments to non-obvious whys.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 (green merge publishes), US2 (live check), US3 (manual paths and rollback)

---

## Phase 1: Setup

- [x] T001 Read `orgId` and `projectId` from the main checkout's
      `packages/website/.vercel/project.json` (`jq '{orgId, projectId}'`; non-secret, research R7)
      and note them for `.github/workflows/ci.yml`. Stop and ask the user if the file is missing.

  Done: `orgId` `team_7kyWMjoD4RbIXMxo0T5tcpkY`, `projectId` `prj_42gmXZLGcGdgjp5YN7BLuFz7KVw2`.

- [x] T002 Confirm `VERCEL_TOKEN` is listed by `gh secret list` (set by the user on 2026-10-11 at
      14:50:48 UTC); never read or print its value.

  Done: `gh secret list` shows `VERCEL_TOKEN 2026-10-11T14:50:48Z` (name and date only).

---

## Phase 2: Foundational (the shared guard)

**Purpose**: the check guard both paths use ([contracts/deployScript.md](contracts/deployScript.md),
research R5).

- [x] T003 Restructure `scripts/deployWebsite.sh` around one flow:
  - parse `--dry-run`;
  - pick the mode from `GITHUB_ACTIONS`;
  - pick the commit: `origin/main` after `git fetch` in the terminal, `GITHUB_SHA` in CI;
  - add the check guard:
    - read the commit's check runs with `gh api` (latest per name);
    - drop "Publish site";
    - refuse, naming each check, when one completed with a conclusion other than `success`,
      `skipped` or `neutral`;
    - refuse when `Supabase Preview` is missing or there are no checks;
    - pending checks: refuse in the terminal; in CI, poll every 15 s for at most 10 minutes, then
      refuse naming the pending ones.
  - Keep `set -euo pipefail`, the pinned `vercel@60.1.3` and the temp-folder cleanup.

  Done. When the guard passes it prints `CI on <sha7> is green: <n> checks, Supabase Preview
included.`, so the run log shows the Supabase check was found. Extra runs beyond the plan, with a
  `gh` shim on `PATH` that fakes `main`'s head or the check runs:
  - `28ad5c5` (backend tests failed): exit 1, `CI on 28ad5c5 failed:` / `Run Tests
(@endzone/backend) (failure)`;
  - `c7a7388` (before the Supabase integration): exit 1, `Supabase has not reported on c7a7388`;
  - a pending `Migrations` in the terminal: exit 1 at once, naming it;
  - a pending `Migrations` in CI that completes on the next poll: one `Waiting for checks` line,
    then green after 15 s (2 polls);
  - the `jq` filter, fed a failed "Publish site": the line is dropped.

**Checkpoint**: `bash scripts/deployWebsite.sh --dry-run` from the main checkout still passes on
`main`'s green head (quickstart step 4, first row).

---

## Phase 3: User Story 1 - A green merge reaches the site without a manual step (Priority: P1) 🎯 MVP

**Goal**: a push to `main` whose CI jobs all pass publishes that commit (FR-001…FR-005, FR-007,
FR-008, FR-009, FR-013).

**Independent Test**: quickstart step 4 (CI-mode dry runs) now; quickstart step 6 (the first real
publish) after the merge.

- [x] T004 [US1] CI mode in `scripts/deployWebsite.sh`:
  - newest-commit guard: `gh api repos/{owner}/{repo}/commits/main --jq .sha` against
    `GITHUB_SHA`; when they differ, print a notice and exit 0 without publishing (research R4);
  - require `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, naming each missing one, and
    never echo the token;
  - write `.vercel/project.json` (`{"orgId": …, "projectId": …}`) into the clean copy instead of
    copying the local link;
  - pass `--token "$VERCEL_TOKEN"` to `vercel deploy --prod --yes --cwd <copy>`;
  - capture the deployment address from stdout and print `Published <sha7>: <address>`;
  - in CI, write `published=true` and `url=<address>` to `$GITHUB_OUTPUT`, and the commit and
    address to `$GITHUB_STEP_SUMMARY`;
  - with `--dry-run`, print the command with the token shown as `***`.
- [x] T005 [US1] In `.github/workflows/ci.yml`, add `workflow_dispatch:` to `on:` and a `publish`
      job named "Publish site" ([contracts/publishJob.md](contracts/publishJob.md)):
  - `needs: [lint, test, build, migrations]`;
  - `if: github.ref == 'refs/heads/main' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')`;
  - `concurrency: { group: publish-site, cancel-in-progress: false }`;
  - `permissions: { contents: read, checks: read }`;
  - job `env`: `GH_TOKEN: ${{ github.token }}` and `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` from
    T001;
  - steps: checkout, `corepack enable`, `actions/setup-node@v4` with `.nvmrc` and the yarn cache,
    then `bash scripts/deployWebsite.sh` with `id: deploy` and
    `VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}` on that step only.

  Done, without `cache: yarn` on setup-node: the job installs nothing (`yarn dlx` and `node` only),
  so restoring the yarn cache would only cost time.

- [x] T006 [US1] Validate `ci.yml`. It parses as YAML (`python3 -c "import yaml…"`, or `node`
      with the `yaml` package if present). The `publish` job's `needs`, `if`, `concurrency` and
      `permissions` match the contract. No `secrets.` reference outside the deploy step.

  Done: parsed with the `yaml` package (no PyYAML here): `on` = `pull_request`, `push`,
  `workflow_dispatch`; `needs`, `if`, `concurrency` and `permissions` as in the contract; the only
  `secrets.` reference is the Deploy step's. `actionlint` (with shellcheck on the `run` blocks):
  0 errors.

- [x] T007 [US1] Quickstart step 4, CI rows. From the main checkout, run
      `bash .worktrees/red-58/scripts/deployWebsite.sh --dry-run` with `GITHUB_ACTIONS=true` and
      `GITHUB_OUTPUT` / `GITHUB_STEP_SUMMARY` pointing at scratch files.
  - `GITHUB_SHA` = an older `main` commit: exit 0 with the not-newest notice.
  - `GITHUB_SHA` = `main`'s head, no `VERCEL_TOKEN`: exit 1 naming it.
  - `GITHUB_SHA` = `main`'s head, `VERCEL_TOKEN=dummy` plus the two IDs: exit 0, the copy holds
    `.vercel/project.json` with the IDs, and no `dummy` appears in the output.

  Record each exit code and its key line under this task.

  Done, from the main checkout on 2026-10-11 (`main` = `d1c85b4`):
  - `GITHUB_SHA=28ad5c5`, no token: exit 0, `::notice::Not publishing 28ad5c5: it is not main's
newest commit (d1c85b4), which publishes itself.`
  - `GITHUB_SHA=d1c85b4`, IDs set, no token: exit 1, `::error::Missing VERCEL_TOKEN.`; with nothing
    set it names all three.
  - `GITHUB_SHA=d1c85b4`, `VERCEL_TOKEN=dummy` and the IDs: exit 0, `CI on d1c85b4 is green: 7
checks, Supabase Preview included.`, the command shown with `--token ***`, `Project link:
{"orgId":"team_7kyWMjoD4RbIXMxo0T5tcpkY","projectId":"prj_42gmXZLGcGdgjp5YN7BLuFz7KVw2"}`;
    `dummy` appears 0 times in the output; `GITHUB_OUTPUT` and the summary stay empty (dry run).

**Checkpoint**: the job and the script are ready; the real publish waits for the merge (T021).

---

## Phase 4: User Story 2 - Each publish is checked on the live site (Priority: P1)

**Goal**: four live answers after every publish (FR-006).

**Independent Test**: the Vitest suite, plus quickstart step 3 against redzoneboss.com and
`www.redzoneboss.com`.

- [x] T008 [P] [US2] Write `packages/website/scripts/checkLiveSite/checkLiveSite.test.ts` first,
      with a fake `fetch` and a no-op `wait`
      ([contracts/liveCheck.md](contracts/liveCheck.md)):
  - four right answers: all ok, and exactly `/`, `/robots.txt`, `/sitemap.xml` and `/nao-existe`
    are requested, never `/jogar`;
  - `/nao-existe` answering 200: that address fails, the others pass;
  - a 308 on `/`: fails, and every request used `redirect: 'manual'`;
  - a network error on every attempt: fails with the error, after exactly 3 attempts;
  - a 503 then a 200: ok after 2 attempts.

  Run it and see it fail, because the module does not exist yet.

  Done: `Failed to load url ./checkLiveSite … Does the file exist?`, 0 tests run. A sixth test
  covers `formatResult` (the contract's line format).

- [x] T009 [P] [US2] Add `'scripts/**/*.test.ts'` to the site project's `include` in
      `packages/website/vitest.config.ts`.
- [x] T010 [US2] Implement `packages/website/scripts/checkLiveSite/types.ts` (the expectation and
      result types) and `checkLiveSite.ts`:
  - `checkLiveSite(baseUrl, { fetch, wait, attempts })`;
  - a CLI entry, run only when the file is executed directly, that prints one line per address in
    the contract's format and exits 0, 1 or 2;
  - erasable TypeScript only, and `import type` for the types, so `node checkLiveSite.ts` runs
    under type stripping.

  The T008 test passes.

  Done: 6 of 6 pass.

- [x] T011 [US2] Prove the test bites:
  - temporarily mark every result ok in `checkLiveSite.ts` and run the test: it fails on the
    wrong-answer, redirect and network-error cases;
  - restore the file and run it again: it passes.

  Record both runs under this task.

  Done:
  - every result forced ok: 4 failed (wrong answer, redirect, network error, retry), 2 passed (all
    right, format);
  - `redirect: 'follow'` instead of `'manual'`: the redirect test fails;
  - restored (file identical to the saved copy): 6 of 6 pass.

- [x] T012 [US2] Quickstart step 3:
  - `node packages/website/scripts/checkLiveSite/checkLiveSite.ts https://redzoneboss.com` prints
    four `ok` lines and exits 0;
  - against `https://www.redzoneboss.com` it reports `/` as `FAIL` and exits 1;
  - without an argument it exits 2.

  Run with the local Node (22.18+) and note the version. Record the output under this task.

  Done with Node v22.23.1: `https://redzoneboss.com` gives `ok   200 /`, `ok   200 /robots.txt`,
  `ok   200 /sitemap.xml`, `ok   404 /nao-existe`, exit 0. `https://www.redzoneboss.com` gives
  `FAIL 307` on all four (the www redirect is still a 307), exit 1. No argument, or `redzoneboss.com`
  without a scheme: the usage line, exit 2. Node prints `MODULE_TYPELESS_PACKAGE_JSON` (the website
  package has no `"type"`), so the job runs it with
  `--disable-warning=MODULE_TYPELESS_PACKAGE_JSON` instead of changing the package's module type.

- [x] T013 [US2] In `.github/workflows/ci.yml`, add the live check step after `deploy`:
  - `if: steps.deploy.outputs.published == 'true'`;
  - run `node packages/website/scripts/checkLiveSite/checkLiveSite.ts https://redzoneboss.com`
    and append its lines to `$GITHUB_STEP_SUMMARY`, keeping the check's exit code as the step's.

  Done: `set -o pipefail` keeps the check's exit code through `tee`, and the lines go to the summary
  as an indented code block. The step run locally against `https://www.redzoneboss.com`: exit 1,
  the four `FAIL` lines in the summary file.

**Checkpoint**: US1 + US2 make the full automatic path.

---

## Phase 5: User Story 3 - Republish and roll back without the automatic path (Priority: P2)

**Goal**: publish now, the terminal fallback and the rollback steps (FR-008, FR-010, FR-011,
FR-012).

**Independent Test**: quickstart step 4, first row, plus reading the README's steps.

- [x] T014 [US3] Quickstart step 4, terminal row: from the main checkout,
      `bash .worktrees/red-58/scripts/deployWebsite.sh --dry-run`:
  - the guard reads `main`'s head and finds `Supabase Preview`;
  - "Publish site" is not counted;
  - the copy's files and the command are listed, and the exit code is 0.

  Then `yarn deploy:website --dry-run` from the main checkout still works on `main`'s script
  (unchanged until the merge). Record both under this task.

  Done on 2026-10-11, `main` = `d1c85b4`: the branch's script prints `CI on d1c85b4 is green: 7
checks, Supabase Preview included.`, the file list and the main checkout's link, exit 0; `main`
  has no "Publish site" check yet, and the filter is covered under T003. `yarn deploy:website
--dry-run` (`main`'s script) prints `Deploying origin/main d1c85b4` and the file list, exit 0.

- [x] T015 [P] [US3] `README.md`.
  - Website: the automatic publish after a green `main`; the one-time token setup (Vercel → Tokens,
    team scope, expiration; `gh secret set VERCEL_TOKEN` from the maintainer's own terminal);
    `yarn deploy:website` as the fallback.
  - Deployment: "publish now" (Actions → CI Pipeline → Run workflow on `main`); re-running a red
    "Publish site"; rollback through Instant Rollback or `yarn dlx vercel@60.1.3 rollback`, with
    the note that Hobby rolls back one deployment only and that after a rollback the next publish
    needs `vercel promote <address>` (research R8); an expired token.
- [x] T016 [P] [US3] `CLAUDE.md`: the `yarn deploy:website` line in Common Commands says that a
      green `main` publishes by itself and that this command is the manual fallback.
- [x] T017 [P] [US3] `docs/DATABASE_MIGRATIONS.md`: on a push to `main`, Supabase applies the
      migrations first; the site's "Publish site" job waits for `Supabase Preview` and does not
      publish if it fails (research R1, confirmed 2026-10-11). Also what to do when the site did not
      publish because of it.

**Checkpoint**: all three stories done; only the merge remains for the real proof.

---

## Phase 6: Polish and Hand-off

- [x] T018 Gates (quickstart step 2): `yarn install --immutable`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`, `yarn test`.

  Done on 2026-10-11, every gate exit 0 through `rtk proxy`. The first `yarn lint` caught three
  errors in `checkLiveSite.ts` (two `strict-boolean-expressions`, one floating promise), fixed with
  explicit `undefined` checks and a top-level `await`; all gates were then run again. Tests:
  backend 180 files (1,448 passed, 3 skipped), shared 7 files (937), website 113 files (1,000,
  including the 6 new ones). Also `actionlint` and `shellcheck`: clean.

- [x] T019 Self-review `git diff origin/main -M`:
  - a scope map under this task (each file → FR);
  - no tool folders;
  - no token value (`git grep -nE "VERCEL_TOKEN=.+"` shows nothing but docs placeholders);
  - comments only for non-obvious whys;
  - nothing under `packages/website/app/` or `game/`.

  Done. Scope map (`git diff origin/main -M`, plus the new files):

  | File                                                           | Serves                                                                           |
  | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
  | `.github/workflows/ci.yml`                                     | FR-001, FR-002, FR-003, FR-005, FR-006, FR-007, FR-008 (dispatch, publish job)   |
  | `scripts/deployWebsite.sh`                                     | FR-002, FR-003, FR-004, FR-005, FR-007, FR-009, FR-011 (both modes, guards)      |
  | `packages/website/scripts/checkLiveSite/checkLiveSite.ts`      | FR-006 (the four live answers)                                                   |
  | `packages/website/scripts/checkLiveSite/types.ts`              | FR-006                                                                           |
  | `packages/website/scripts/checkLiveSite/checkLiveSite.test.ts` | FR-006 (Constitution II)                                                         |
  | `packages/website/vitest.config.ts`                            | FR-006 (the site project runs the test)                                          |
  | `README.md`                                                    | FR-010, FR-012, FR-013 (publish, token, publish now, re-run, rollback)           |
  | `CLAUDE.md`                                                    | FR-012                                                                           |
  | `docs/DATABASE_MIGRATIONS.md`                                  | FR-009, FR-012                                                                   |
  | `specs/058-site-auto-deploy/*`                                 | the feature's spec, plan, research, contracts, quickstart and tasks              |
  | `specs/055-site-seo/tasks.md`                                  | RED-55's T016 record (the live check after its deploy), committed on this branch |
  - No tool folders: the change is exactly the files in the table.
  - `git grep -nE "VERCEL_TOKEN=.+"` finds only `VERCEL_TOKEN=dummy` in this file's dry-run records.
  - Comments added: why `skip_unless_newest` exists (an older run finishing late would roll the site
    back), why the guard needs the Supabase check (schema first), and why `/jogar` is not checked
    (release flag).
  - Nothing under `packages/website/app/` or `packages/website/game/`.

- [x] T020 Ask the user for the ok. Then push and open the PR "RED-58: Deploy automático do site
      pelo GitHub Actions depois do CI verde", whose body has:
  - what changed;
  - the scope map;
  - that merging it is the first automatic publish, with the secret already set.

  Watch the PR's CI. The publish job must show as skipped there.

  Done: PR #21 opened on 2026-10-11 after the user's ok. Its CI passed (lint, the three test legs,
  migrations, build); "Publish site" showed as skipped, and `Supabase Preview` as "skipping" (no
  preview branches on the free plan).

- [x] T021 After the user merges, watch the `main` run (quickstart step 6):
  - "Publish site" starts after every other job;
  - the Supabase check is found;
  - `Published <sha7>: <address>` and four `ok` lines appear;
  - redzoneboss.com serves the commit within 10 minutes of the last CI job.

  Record the times and the address in this task, in a follow-up commit or the next PR. Then
  `/finish-issue RED-58`.

  Done. The user merged PR #21 as `1c37670` at 23:55:33 UTC on 2026-10-11; `main` run 38186087964:
  - `Supabase Preview` ran 23:56:05–23:56:10, success.
  - The last CI job (Build Workspaces) finished at 00:03:20; "Publish site" started at 00:03:22,
    after every other job (FR-001, SC-003).
  - Its log: `CI on 1c37670 is green: 7 checks, Supabase Preview included.`, then
    `Published 1c37670: https://website-dnc5foo9u-redzonegames-projects.vercel.app` (aliased to
    redzoneboss.com, ready in 2 minutes), then `ok   200 /`, `ok   200 /robots.txt`,
    `ok   200 /sitemap.xml`, `ok   404 /nao-existe`. The job finished at 00:05:39.
  - redzoneboss.com served the commit 2 min 15 s after the last CI job (SC-002: under 10 minutes);
    `vercel inspect redzoneboss.com` showed that deployment as production.
  - The token appeared only as `***` (SC-004).
  - Warnings, none blocking: `actions/checkout@v4` and `actions/setup-node@v4` target the deprecated
    Node 20 (forced to Node 24 by GitHub), and a `punycode` deprecation from the runner.

  `/finish-issue RED-58` then removed the worktree and the local branch; the issue stayed in Done
  (no `LINEAR_API_KEY`). This record rode on RED-57's branch.

---

## Dependencies

- T001 → T005 (the IDs). T003 → T004 → T007. T005 → T006 → T013.
- T008 before T010 (test first); T009 any time before running T008's test through the suite.
- T010 → T011 → T012 → T013.
- T014 needs T003 and T004. T015–T017 are independent docs.
- T018 after all code tasks; T019 → T020 → T021.

## Parallel Opportunities

- US2's T008 and T009 can run while US1's T004 is being written (different files).
- T015, T016 and T017 touch different files and can be written together.

## Implementation Strategy

1. Phases 1–3 (MVP): the green merge publishes. Validated by dry runs now and by the merge later.
2. Phase 4: the live check, test first.
3. Phase 5: the docs and the terminal path.
4. Phase 6: gates, review, PR after the user's ok, then the first real publish watched and
   recorded.
