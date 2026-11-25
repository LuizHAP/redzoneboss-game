# Feature Specification: `yarn ship` Merges the Pull Request and Publishes the Site

**Linear**: RED-120 (https://linear.app/redzonegame/issue/RED-120/ferramentas-yarn-ship-faz-o-merge-do-pr-e-publica-o-site)

**Feature Branch**: `lpansarini/red-120-ferramentas-yarn-ship-faz-o-merge-do-pr-e`

**Created**: 2026-11-25

**Status**: Draft

**Player notes**: none

**Input**: User description: "RED-120: Ferramentas: yarn ship faz o merge do PR e publica o site. After each merge the owner runs `yarn deploy:website` by hand. One command, `yarn ship <PR number>`, should merge the pull request and publish the site, with no other step."

## Original Issue

**RED-120: Ferramentas: yarn ship faz o merge do PR e publica o site**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · no comments.

> ## Contexto
>
> Depois de cada merge, o dono roda `yarn deploy:website` à mão para publicar o redzoneboss.com. O script já só publica um commit do main quando o `local-ci` do PR está verde e o Supabase aplicou as migrations, mas alguém precisa lembrar de rodar depois do merge, esperar o Supabase e acompanhar.
>
> ## Escopo
>
> - Um comando `yarn ship <número do PR>` que faz o merge do PR (squash, como hoje) pelo terminal e publica o site em seguida, sem outro passo.
> - Antes do merge, confere que o `local-ci` do head do PR está verde; se não estiver, para e diz o porquê, sem fazer o merge.
> - Depois do merge, espera o check do Supabase no commit do main e roda o `yarn deploy:website` com as mesmas travas de hoje.
> - Mostra no fim o que aconteceu: o commit publicado e o endereço do deploy, ou em que passo parou.
>
> ## Pronto quando
>
> - `yarn ship <PR>` com o `local-ci` verde faz o merge e publica o site, com teste do fluxo; com o `local-ci` vermelho ou ausente, não faz o merge.

## Design source

No screen and no artboard: the feature is a terminal command, and its only output is text in the
owner's shell.

What the code does today:

- `scripts/deployWebsite.sh` (`yarn deploy:website [--dry-run]`) publishes `origin/main`'s newest
  commit to redzoneboss.com through a pinned Vercel CLI (`vercel@60.1.3`) from a clean copy of the
  commit. Outside GitHub Actions it needs the Vercel link in the git-ignored
  `packages/website/.vercel/project.json` and refuses without it.
- Its `guard_checks` reads the commit's check runs. When `local_ci_green` holds, the GitHub Actions
  jobs are not required, which is the normal case while Actions does not run for the repository.
  It always requires a `Supabase Preview` check, and refuses when that check failed, never
  appeared, or is still pending. Locally it does not wait: a pending check is a refusal ("is not
  finished yet. Wait for it"). Only the CI run waits, up to 10 minutes, polling every 15 seconds.
- `local_ci_green` accepts a green `local-ci` status on the main commit itself, or on the head of
  the pull request the commit came from when `tree_of(head) == tree_of(main commit)`. A squash merge
  makes a new commit with the same files, so the trees match only when main had not moved between
  the pull request's head and the merge. A pull request merged while behind main fails this check.
- `skip_unless_newest` only runs in CI; locally the script always takes `origin/main` after a
  fetch.
- `scripts/ciLocal.sh` (`yarn ci:local [commit]`) runs the CI jobs on a clean copy of a commit and
  posts the `local-ci` status on it (`pending`, then `success`, or `failure` with "Failed at:
  <step>").
- `docs/DATABASE_MIGRATIONS.md` explains that Supabase's GitHub integration deploys every push to
  main to the real project and reports as the commit's `Supabase Preview` check, so the site must
  not go out before it passes. It also says to update a pull request with main before merging one
  that has a migration, and that branch protection is not available, so nothing but the owner's
  care stops a red merge today.
- Pull requests are squash-merged by the owner (`CLAUDE.md`, Workflow), then `/finish-issue`
  closes the issue.
- No script under `scripts/` has a test today. The nearest pattern is
  `packages/website/scripts/checkLiveSite/checkLiveSite.test.ts`, which tests a script's flow with
  an injected fake `fetch`.

## Clarifications

### Session 2026-11-25

- Q: When the pull request's head has no `local-ci`, does `yarn ship` run `yarn ci:local` itself or
  only refuse? → A: It runs `yarn ci:local <head sha>` itself, waits for it, and merges only if it
  posts success. A `failure` is still refused without a merge and without an automatic re-run, as
  the issue says.
- Q: Does `yarn ship` delete the pull request's remote branch after the merge? → A: Yes, as the
  merge button does. A failed deletion is a warning and the publish goes on.
- Q: What does `yarn ship` do with a pull request that is mergeable but behind main? → A: It
  refuses with "update the branch and run `yarn ci:local` again".
- Q: Are the three additions kept (resume after a merge, a check that main did not move before the
  deploy, pre-merge checks of the `gh` sign-in and the Vercel link)? → A: Yes, all three.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - One command from a green pull request to the live site (Priority: P1)

The owner has a pull request whose head has a green `local-ci`. They run `yarn ship 123`. The
command merges the pull request with a squash, waits for Supabase to apply the migrations on the new
main commit, publishes the site, and prints the commit and the deploy address.

**Why this priority**: this is the whole issue. Today the owner merges in the browser, then must
remember to run the deploy, wait for Supabase and watch it.

**Independent Test**: run the command against a fake GitHub and a fake deploy (all the flow's
outside calls replaced) with a green `local-ci`, and check the merge call, the wait, the deploy
call and the final report.

**Acceptance Scenarios**:

1. **Given** pull request 123 is open, mergeable, based on main's newest commit, and its head has
   `local-ci` = success, **When** the owner runs `yarn ship 123`, **Then** the pull request is
   squash-merged, the command waits for the merge commit's `Supabase Preview` check to pass, runs
   `yarn deploy:website` once, and prints the published commit (short SHA) and the deploy address.
2. **Given** the Supabase check is still pending after the merge, **When** the command waits,
   **Then** it polls and prints which check it waits for, and publishes only when the check passes.
3. **Given** the deploy succeeds, **When** the command ends, **Then** it exits 0 and the last lines
   are the pull request, the merge commit, the published commit and the deploy address.

---

### User Story 2 - Only a green `local-ci` reaches the merge (Priority: P1)

The owner runs `yarn ship` on a pull request whose head has no `local-ci` yet. The command runs
`yarn ci:local` on the head itself, waits for it (about 10 to 15 minutes, which is expected), and
merges only if it ends in success. A `local-ci` that is red is refused with no merge and no
automatic re-run. One that is still running is waited for, never started a second time.

**Why this priority**: the repository has no branch protection, so this command is the gate. The
issue's "done" names it: red or absent `local-ci` means no merge. The owner chose to have the
command produce the missing one, so the owner does not run `ci:local` and `ship` one after the
other.

**Independent Test**: with a fake GitHub and a fake `ci:local`, run the command for a head with
`failure`, with `pending`, and with no `local-ci` status, and check the merge calls, the
`ci:local` calls and the exit code of each.

**Acceptance Scenarios**:

1. **Given** the head's `local-ci` is `failure` (or `error`), **When** the owner runs `yarn ship 123`, **Then** nothing is merged, `yarn ci:local` is not started, and the output names the state
   and its description (for example "Failed at: Run Tests: @endzone/league") and says to fix the
   branch and run `yarn ci:local <head short SHA>` or `yarn ship` again.
2. **Given** the head's `local-ci` is `pending` (a run in progress for that head, on this machine or
   another), **When** the owner runs it, **Then** the command does not start another run, waits for
   the status to change, and goes on by the new state (merge on `success`, stop on `failure`). If it
   is still `pending` after the wait limit, it stops with no merge and says so.
3. **Given** the head has no `local-ci` status and no other `yarn ci:local` is running on this
   machine, **When** the owner runs it, **Then** the command runs `yarn ci:local <head sha>`, prints
   that it takes about 10 to 15 minutes, and, when it ends, reads the head's `local-ci` again from
   GitHub. It merges only if that status is `success`.
4. **Given** the `yarn ci:local` the command ran fails, **When** it ends, **Then** nothing is merged,
   the command prints "stopped at: local-ci" with the step `ci:local` reports, and does not run it
   again.
5. **Given** another `yarn ci:local` is running on this machine (for any commit), **When** the
   owner runs `yarn ship` on a head with no `local-ci`, **Then** the command does not start a
   second one: it waits for the first to end, up to the wait limit, and then starts its own. After
   the limit it stops with no merge and says which run held the machine.
6. **Given** the head moves while the command waits for `local-ci` (a push to the branch), **When**
   the status turns green, **Then** the command stops before the merge and says the green `local-ci`
   was for an older head.
7. **Given** a green `local-ci` posted on an older commit of the branch, not on the current head,
   **When** the owner runs it, **Then** it counts as missing for the head, and scenario 3 applies.

---

### User Story 3 - A stopped run says where it stopped, and can be run again (Priority: P2)

The merge worked but Supabase failed, never reported, or the deploy was refused. The command prints
the step it stopped at, the merge commit, and what to do. Running `yarn ship 123` again continues
from where it stopped instead of failing on the merged pull request.

**Why this priority**: the failure after a merge is the costly one; the pull request cannot be
un-merged by the command, so the owner needs to know the state at once.

**Independent Test**: with a fake GitHub, make the Supabase check fail, and then never appear, and
check the report and that the deploy was not called; then run again on the merged pull request with
the check green and check that no second merge was attempted and the deploy ran.

**Acceptance Scenarios**:

1. **Given** the merge worked and the `Supabase Preview` check failed on the merge commit, **When**
   the command reads it, **Then** it does not deploy, prints "stopped at: Supabase check", the
   merge commit and the check's name, and exits non-zero.
2. **Given** the merge worked and the Supabase check never appeared within the wait limit, **When**
   the limit passes, **Then** it does not deploy, and says to check the GitHub integration
   (`docs/DATABASE_MIGRATIONS.md`).
3. **Given** `yarn deploy:website` refuses or fails, **When** the command gets its exit code,
   **Then** it prints "stopped at: deploy" with the script's own message, and exits non-zero.
4. **Given** the pull request is already merged, **When** the owner runs `yarn ship 123`, **Then**
   no merge is attempted, and the command goes on to the Supabase wait and the deploy for the merge
   commit, unless main's newest commit already is the published one it can tell about.
5. **Given** the pull request is closed without a merge, **When** the owner runs it, **Then** the
   command stops before doing anything and says so.

---

### User Story 4 - Problems that would only show after the merge stop before it (Priority: P2)

Some failures cannot be undone once the merge happens: a deploy that will be refused, or a missing
tool. The command checks them first and stops with the reason, the merge not made.

**Why this priority**: a merge that cannot be followed by a deploy leaves main ahead of the site
with no signal, which is what the owner wants to stop watching for.

**Independent Test**: with a fake GitHub and fake environment, check each refusal with no merge
call.

**Acceptance Scenarios**:

1. **Given** the Vercel link `packages/website/.vercel/project.json` is missing, **When** the owner
   runs the command, **Then** nothing is merged and the output gives the same link steps as
   `yarn deploy:website`.
2. **Given** the pull request has conflicts with main, **When** the owner runs it, **Then** nothing
   is merged and the output says so.
3. **Given** the pull request is mergeable but its head is behind main's newest commit, **When**
   the owner runs it, **Then** nothing is merged, and the output says "update the branch and run
   `yarn ci:local` again". After a squash the main commit's files differ from the head's, so
   `deploy:website`'s `local_ci_green` would not accept the `local-ci`, and the deploy would be
   refused after a merge that cannot be undone. This check runs before `ci:local`, so a branch that
   must be updated costs no CI run.
4. **Given** `gh` is not signed in, or the pull request number does not exist, **When** the owner
   runs it, **Then** nothing is merged and the output says what is wrong.
5. **Given** no pull request number, or a value that is not a number, **When** the owner runs it,
   **Then** the command prints the usage line and does nothing else.

---

### User Story 5 - The branch is cleaned up like GitHub's button does (Priority: P3)

After the merge, the pull request's branch on GitHub is deleted, as the merge button offers.

**Why this priority**: housekeeping; it does not change what is published.

**Independent Test**: with a fake GitHub, check that the merge call asks for the branch deletion,
and that a failed deletion does not stop the publish.

**Acceptance Scenarios**:

1. **Given** a merged pull request, **When** the merge call is made, **Then** the remote branch is
   deleted with it, as the merge button does. `/finish-issue` removes the local branch and worktree
   and proves the merge through the merged pull request, not the branch.
2. **Given** the branch cannot be deleted (already gone, no permission), **When** the merge worked,
   **Then** the command warns and goes on to publish.

---

### Edge Cases

- Main moves between the merge and the deploy (another pull request merged by someone else):
  `deploy:website` always takes `origin/main`'s newest commit, so it would publish a commit the
  command did not wait for. The command checks, after the wait, that `origin/main` still is the
  merge commit. If it is not, it stops before the deploy and says which commit is newer, since that
  one has its own Supabase and `local-ci` state to read.
- Two squash merges back to back: each publish waits for its own Supabase check; the second
  `yarn ship` publishes both changes.
- The owner runs it from a worktree: `deploy:website` takes the repository root of where it runs
  and needs the Vercel link there. The command uses the same check as the deploy and stops before
  the merge when the link is missing, with the link steps (the main checkout has it).
- The `yarn ci:local` that `ship` starts is killed or the owner presses Ctrl-C: `ci:local`'s own
  trap posts `failure` for a non-zero exit, so a later `yarn ship` stops on the red status until
  the owner runs `yarn ci:local <head short SHA>`. A hard kill can leave the status `pending`, and
  `ship` then waits out its limit and stops with that reason.
- The PR head is not on the machine: `ship` fetches it (`origin` `pull/<n>/head`) so `ci:local` can
  check out the commit.
- The `gh` merge call fails (GitHub error, a check "not allowed", a race with another merge): the
  command reports "stopped at: merge", and nothing else ran.
- The Vercel CLI prints extra lines: the deploy address is the script's last line, the same line
  `deploy:website` already prints as `Published <sha>: <url>`.
- The wait for Supabase is cut short by the owner (Ctrl-C): the merge stays; running the command
  again continues.
- `--dry-run`: not part of the issue's scope. The command makes a real merge; nothing in it should
  pretend otherwise. `yarn deploy:website --dry-run` remains the way to preview an upload.

## Requirements _(mandatory)_

### Functional Requirements

**The command**

- **FR-001**: The repository MUST have a `ship` script in the root `package.json`, so `yarn ship <PR number>` runs it, next to `deploy:website` and `ci:local`.
- **FR-002**: The command MUST take one argument, the pull request number, and print its usage and
  stop when it is missing or not a positive integer.
- **FR-003**: The command MUST take the pull request's repository from `gh`'s current repository,
  as `deploy:website` and `ci:local` do (`repos/{owner}/{repo}`), with no repository name written
  in the script.

**Before the merge**

- **FR-004**: Before any merge, the command MUST read the pull request's state, its head commit
  and its mergeability from GitHub, and stop without merging when the pull request does not exist,
  is closed without a merge, or has conflicts.
- **FR-005**: Before any merge, the command MUST read the `local-ci` status of the pull request's
  **head commit** (the same context `yarn ci:local` posts), and merge only when its state is
  `success`, read from GitHub after any wait or run. For `failure` or `error` it MUST stop, merge
  nothing, start no `ci:local`, and name the state with its description.
- **FR-006**: When the head has no `local-ci` status, the command MUST fetch the head, run `yarn ci:local <head sha>` itself, tell the owner it takes about 10 to 15 minutes, and then read the
  status again by FR-005. If `ci:local` exits non-zero it MUST stop at "local-ci" and MUST NOT run
  it a second time. A green `local-ci` on an older commit of the branch counts as missing.
- **FR-006a**: When the head's `local-ci` is `pending`, the command MUST wait for it to change and
  MUST NOT start another `ci:local` for that head. The wait polls GitHub and has a time limit of 30
  minutes (twice the expected run); at the limit it MUST stop with no merge and say the status
  stayed `pending`.
- **FR-006b**: The command MUST NOT start a `yarn ci:local` while another one runs on this machine
  (`ci:local` uses a fixed local Supabase port, 56422, and a worktree per commit under
  `.worktrees/ci-<sha>`). It MUST wait for that run to end, within the same 30-minute limit, then
  start its own; past the limit it MUST stop with no merge and name the run that held the machine.
  How it detects the running one is the plan's choice.
- **FR-006c**: If the pull request's head commit changed while the command waited or ran
  `ci:local`, it MUST stop before the merge, since the green status belongs to an older head.
- **FR-007**: When the pull request is mergeable but its head is behind main's newest commit, the
  command MUST stop before the merge, and before any `ci:local` run, with the reason and the fix
  ("update the branch and run `yarn ci:local` again"). The reason is in the deploy's tree
  comparison, and the message says it plainly.
- **FR-008**: Before any merge, the command MUST check what the deploy needs outside CI (the Vercel
  link, `gh` signed in) and stop without merging when it is missing, so a merge is never followed
  by a refusal the command could have seen.

**The merge**

- **FR-009**: The command MUST merge with a squash, through `gh`, with no other merge method and
  the commit title and body GitHub's squash button would give.
- **FR-010**: The command MUST NOT merge a pull request that is already merged, and MUST go on to
  the wait and the deploy for its merge commit (User Story 3).
- **FR-011**: The command MUST delete the pull request's remote branch with the merge, and treat a
  failed deletion as a warning, not a stop.
- **FR-012**: When the merge call fails, the command MUST stop and report "stopped at: merge" with
  `gh`'s message, and run nothing after it.

**After the merge**

- **FR-013**: After the merge, the command MUST read the merge commit's SHA, fetch `origin/main`,
  and wait for the `Supabase Preview` check run on that commit to complete. While waiting it MUST
  print what it waits for.
- **FR-014**: It MUST stop, without deploying, when the check completes with any conclusion but
  `success`, `skipped` or `neutral` (the rule `guard_checks` applies), and when the check has not
  appeared or completed after the wait limit. The limit is 10 minutes, polling every 15 seconds,
  as the CI job does.
- **FR-015**: Before the deploy, the command MUST check that `origin/main` still is the merge
  commit, and stop with the newer commit's SHA when it is not (see Edge Cases).
- **FR-016**: The command MUST then run `yarn deploy:website`, with no flag and no change to the
  script's checks. Every refusal of `scripts/deployWebsite.sh` (`local_ci_green`, `guard_checks`,
  the Supabase requirement, the Vercel link, the pinned CLI version) stays as it is, and the
  command MUST NOT bypass, copy or loosen any of them. A refusal by the deploy is reported as
  "stopped at: deploy" with the script's output.

**The report**

- **FR-017**: At the end, success or not, the command MUST print the pull request number, the
  merge commit (short SHA, or "not merged"), and either the published commit and the deploy
  address, or the name of the step where it stopped and why. The steps are: `checks before the
merge`, `local-ci`, `merge`, `Supabase check`, `deploy`.
- **FR-018**: The command MUST exit 0 only when the site was published, and non-zero in every
  other case, a stop before the merge included.

**Tests and docs**

- **FR-019**: The flow MUST have a test that runs the whole command with the outside calls
  replaced (GitHub through `gh`, `git fetch`, the deploy script, the waiting), covering: a green
  `local-ci` merges and deploys, in that order; a `failure` makes no merge call and no `ci:local`
  call; a missing `local-ci` runs `ci:local` once, then merges on a green status and does not merge
  on a red one; a `pending` one is waited for, starts no `ci:local`, and does not merge after the
  limit; a `ci:local` already running on the machine is waited for and a second one is never
  started; a head that moved during the wait makes no merge call; a branch behind main makes no
  merge and no `ci:local` call; an already merged pull request is not merged again; a failed and an
  absent Supabase check make no deploy call; a moved main makes no deploy call. The test MUST NOT
  call GitHub or Vercel, and MUST NOT sleep for real.
- **FR-020**: Each of those tests MUST fail when the behaviour it covers is removed (for example,
  with the `local-ci` check taken out, the red and pending cases must fail, and with the machine
  check taken out, the second-`ci:local` case must fail).
- **FR-021**: The README's Deployment section and `CLAUDE.md`'s Workflow section MUST say that
  `yarn ship <PR>` is how the owner merges and publishes, and that `yarn deploy:website` stays for
  a publish without a merge. `docs/DATABASE_MIGRATIONS.md`'s "merge only on green" paragraph MUST
  point to it.
- **FR-022**: `scripts/deployWebsite.sh` and `scripts/ciLocal.sh` MUST keep their behaviour. A
  change to either is allowed only when needed to call them, and then it needs its own test.

### Key Entities

- **Pull request**: the GitHub pull request named by the number; carries its head commit, its
  state, its mergeability and its base.
- **`local-ci` status**: the commit status `yarn ci:local` posts on the pull request's head, with
  state `pending`, `success`, `failure` or `error` and a short description.
- **Merge commit**: the squash commit the merge makes on main.
- **`Supabase Preview` check run**: the check Supabase's GitHub integration posts on the merge
  commit when it has applied (or failed to apply) the migrations.
- **Ship report**: the final text; the pull request, the merge commit, the published commit and
  address, or the step that stopped.

## Measurement _(mandatory)_

No event and no chart change. This is a maintainer tool that runs in the owner's terminal, outside
the game and the site, so there is nothing for PostHog's catalog to count and no user to measure
(constitution VI: a feature that needs no measurement says why). What shows it works is the run's
own report and the deployment history on Vercel and GitHub.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: After a merge through `yarn ship`, the owner runs no other command to get the site
  published; the run ends with the commit and the address.
- **SC-002**: In the flow test, a pull request whose `local-ci` is `failure`, or `pending` past the
  limit, or whose run ends red, produces zero merge calls; a missing one produces a merge only
  after a `ci:local` that posted success. Each case is a separate test that fails without the
  check.
- **SC-002a**: In the flow test, no scenario starts a second `ci:local` while one is running, and
  none starts one for a head whose `local-ci` is `pending` or `failure`.
- **SC-003**: In the flow test, no scenario calls the deploy before the `Supabase Preview` check
  passed, or when `origin/main` is not the merge commit.
- **SC-004**: Every stop prints its step, from the five named in FR-017, and the next action.
- **SC-005**: The deploy's own checks are untouched: the diff does not weaken
  `scripts/deployWebsite.sh`.
- **SC-006**: Running `yarn ship` a second time on a pull request that stopped after the merge
  never makes a second merge call.
- **SC-007**: The first real use publishes the site on the owner's next pull request; the report's
  commit matches `origin/main` and the address answers 200.

## Assumptions

- The owner still reads the diff and decides to merge. Running `yarn ship <PR>` is that decision;
  the command only removes the steps after it.
- `gh` is installed and signed in with the rights to merge, as `deploy:website` and `ci:local`
  already assume. The command adds no token and no setting.
- Squash is the only merge method, as today, and GitHub's default squash title and body stay.
- The command is run from a checkout that has the Vercel link (the main checkout). A worktree
  without the link stops before the merge, by FR-008.
- While GitHub Actions does not run for the repository, the `local-ci` status stands in for the
  Actions jobs, as `deploy:website` already accepts. If Actions runs again, the deploy's own guard
  still decides what it requires, and this command only gates the merge on `local-ci`. Whether it
  should accept green Actions checks in place of `local-ci` is not part of this issue.
- The live-site checks that the CI "Publish site" job runs after a deploy (`/`, `/robots.txt`,
  `/sitemap.xml`, `/nao-existe`) are not part of `deploy:website` and not part of this issue.
- The wait for the Supabase check uses the CI job's limit and rate, 10 minutes and 15 seconds;
  `scripts/deployWebsite.sh` does not wait outside CI, so the waiting is this command's. The wait
  for a `local-ci` that is pending or for another `ci:local` on the machine is 30 minutes, since a
  run takes about 10 to 15 minutes.
- `ci:local` posts its status only when the commit is on GitHub, which a pull request's head is.
- How the command is written (a shell script like its siblings, or TypeScript with injected calls
  like `checkLiveSite`) is the plan's choice. The requirement is that its flow is testable without
  GitHub or Vercel. No script under `scripts/` is tested today, so the plan must also say where the
  test runs in `yarn test`.
- `/finish-issue` and the Linear flow stay as they are; it still finds the merge by the pull
  request's title.
