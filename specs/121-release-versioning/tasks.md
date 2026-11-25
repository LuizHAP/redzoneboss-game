# Tasks: Every Site Deploy Gets a Version, a Changelog Entry and a Tag

**Input**: Design documents from `specs/121-release-versioning/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code; the Polish phase proves each test again by removing the behaviour it covers (quickstart,
revert check).

**Organization**: grouped by user story. Paths are written in full from the repository root. Tests
run with `yarn workspace @endzone/tools run test src/release`,
`yarn workspace @endzone/shared run test` and `yarn workspace @endzone/website run test <path>`.
Add no comment that narrates a task or cites an FR or task ID (the owner's rule); a comment is only
for a non-obvious why. Never run the site's dev server.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline, the outside facts the plan relies on, and the design source, checked
before code

- [ ] T001 Install the worktree (`yarn install` in `.worktrees/red-121`) and run `yarn workspace @endzone/tools run test`, `yarn workspace @endzone/shared run test` and `yarn workspace @endzone/website run test game/screens game/components/gameShell` for a green baseline; confirm `git diff origin/main -- scripts/deployWebsite.sh` is empty
- [x] T002 [P] Check the plan's outside facts on this machine, read-only, in a throwaway repository under the scratchpad and on the real one, and note any difference in `specs/121-release-versioning/research.md`: `gh release create --help` lists `--verify-tag`, `--title` and `--notes`; `gh release view <tag> --json url,body` returns those two fields and prints `release not found` on stderr for a missing tag; `git for-each-ref --format=%(refname:strip=2)%09%(objectname)%09%(*objectname) refs/tags` prints a peeled commit for an annotated tag and an empty third column for a lightweight one; `%(taggerdate:unix)` prints seconds; `git diff-tree --no-commit-id --name-only -r --diff-filter=A <sha>` on a real squash commit of `main` that adds a spec (for example the one of `feat(field): ... (#108)`) lists `specs/108-.../spec.md`; `git ls-remote --tags origin 'refs/tags/v*'` prints nothing today; `gh api "repos/endzone-manager/endzone-simulator/releases?per_page=30"` answers 200 with the owner's own token
- [x] T003 [P] (the canvas could not be opened while building; built from the plan and the owner's note, see research.md Build notes) Read the four RED-121 artboards on the canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, the Carreira page: "About · novidades", its phone and light-theme variant, "About · sem a seção quando a leitura falha", "Menu da conta · What's new") and note in `specs/121-release-versioning/research.md` (R9) the section's heading and structure, the date format, the version's form in each release heading, the menu item's icon and label, and the spacing and colours to match. If "Menu da conta · What's new" is not on the canvas yet, stop and ask the owner

**Checkpoint**: baseline green, outside facts and design source known

---

## Phase 2: Foundational

**Purpose**: the shapes, the body format, the version rules and the fakes every story uses

**CRITICAL**: no story starts before this phase is done. The pure rule files (subject, version, spec
header, changes, items) are here because stories 1 and 3 both need them; their cases are the ones of
FR-007, FR-011, FR-016 to FR-018 and FR-023.

- [x] T004 [P] Define `ChangeLine`, `ReleaseBodyInput` and `ReleaseSummary` of `data-model.md` in `packages/shared/src/types/releaseNotes.ts`
- [x] T005 [P] Define `PLAYER_NOTES_HEADING`, `FIXES_AND_IMPROVEMENTS` and `EARLIER_HISTORY_NOTE` in `packages/shared/src/constants/releaseNotes.ts`
- [x] T006 [P] Write the test of the version helpers first: `parseVersionTag` accepts `v1.4.0` and rejects `1.4.0`, `v1.4`, `v1.4.0-rc1`, `v01.4.0` and `vx`; `compareVersions` orders by major, minor, patch (`v1.10.0` after `v1.9.0`); `formatVersionTag`, in `packages/shared/src/utils/versionTag.test.ts`
- [x] T007 Implement `parseVersionTag`, `compareVersions` and `formatVersionTag` in `packages/shared/src/utils/versionTag.ts` (depends on T006)
- [x] T008 [P] Write the test of the body writer first: the layout of `contracts/releaseBody.md` (three sections in order, `Deployed` in UTC with `Z`, the full commit SHA linked, `Compare` only with a previous tag, `Address: not available` with none, `#123 title` and `abc1234 subject` lines, the earlier-history line on the first release, `For players` bullets with `Fixes and improvements` last), in `packages/shared/src/utils/formatReleaseBody.test.ts`
- [x] T009 Implement `formatReleaseBody(input)` in `packages/shared/src/utils/formatReleaseBody.ts` (depends on T004, T005, T008)
- [x] T010 [P] Write the test of the body reader first: the round trip of `formatReleaseBody`; a body with no `## For players`, no bullet, no `Deployed` or a bad date returns `undefined`; `\r\n` line endings; hand-added notes elsewhere are ignored; items are plain text (a `<script>` title comes back as text), in `packages/shared/src/utils/parseReleaseBody.test.ts`
- [x] T011 Implement `parseReleaseBody(body)` in `packages/shared/src/utils/parseReleaseBody.ts` (depends on T004, T005, T009, T010)
- [x] T012 [P] Define `BumpLevel`, `VersionTag`, `RawCommit`, `Change`, `PlayerItems`, `Plan`, `ReleaseOutcome` and `ReleaseDeps` of `data-model.md` in `packages/tools/src/release/types.ts`
- [x] T013 [P] Write the test of the subject parser first: `(#123)` and a trailing `- #123` give the number and are removed from the title; no number gives `undefined`; `RED-110: ...` and `feat(field): ...` and `feat: ...` are minor; `feature: ...` and `fix(league): ...`, `chore:`, `test:`, `docs:`, `refactor:`, `perf:` and a subject with no type are patch; `feat!:`, `fix(x)!:`, `RED-12!:` and `BREAKING CHANGE` in the body are major, in `packages/tools/src/release/parseCommitSubject.test.ts`
- [x] T014 Implement `parseCommitSubject(subject, body)` in `packages/tools/src/release/parseCommitSubject.ts` (depends on T012, T013)
- [x] T015 [P] Write the test of the version rule first: the largest change wins; a minor resets the patch and a major resets both; no tag starts from `1.0.0` (a patch gives `1.0.1`, a minor `1.1.0`); the highest of `v1.9.0` and `v1.10.0` is `v1.10.0`, in `packages/tools/src/release/nextVersion.test.ts`
- [x] T016 Implement `largestLevel(changes)` and `nextVersion(latest, level)` with the `1.0.0` baseline in `packages/tools/src/release/nextVersion.ts` (depends on T007, T012, T015)
- [x] T017 [P] Write the test of the spec header reader first: the title is the first line without `# Feature Specification: `; an empty title, another first line or an empty file is unusable; `**Player notes**: none` before the first `## ` heading opts out (any case of `none`, trailing spaces); the same text inside a single-line HTML comment, after the first `## ` heading, or as `**Player notes**: all` does not; and the template override's own guidance line does not opt a new spec out (read `.specify/templates/overrides/spec-template.md` in the test), in `packages/tools/src/release/parseSpecHeader.test.ts`
- [x] T018 Implement `parseSpecHeader(text)` returning `{ title, optedOut }` in `packages/tools/src/release/parseSpecHeader.ts` (depends on T017)
- [x] T019 [P] Write the test of the fake first: an in-memory `main` history with squash-style commits and the specs each adds, local and remote tags (annotated, with a date), releases, a call log in order, a fake clock, scripted failures per method, an unset method throws `unexpected call: <name>` and no call may repeat more than 10,000 times, in `packages/tools/src/release/testing/fakeReleaseDeps.test.ts`
- [x] T020 Build the fake `ReleaseDeps` (git, GitHub, clock) in `packages/tools/src/release/testing/fakeReleaseDeps.ts` (depends on T012, T019)
- [x] T021 [P] Write the test of the changes reader first: the first-parent commits after the previous tag's commit up to and including the published one, oldest first, with number, title, level and added spec paths; with no previous tag only the published commit; a merge commit's second-parent commits are not listed, in `packages/tools/src/release/readChanges.test.ts`
- [x] T022 Implement `readChanges(deps, from, to)` in `packages/tools/src/release/readChanges.ts` (depends on T014, T020, T021)
- [x] T023 [P] Write the test of the items builder first (FR-023): an added spec becomes an item with its English title; a spec the change only edits does not; a fix with no spec gives the single `Fixes and improvements` line; a spec with `**Player notes**: none` is left out and its change counts toward that line; a spec with no title falls back to the line; a title-less pull request (`feat(field): ... (#108)`) still finds its spec; two changes adding the same path give one item; a change that adds two specs gives two; a release of only fixes has only the line; items are in commit order and the line is last; no number, SHA, `RED-n` key or pull request title appears, in `packages/tools/src/release/readPlayerItems.test.ts`
- [x] T024 Implement `readPlayerItems(deps, changes)` in `packages/tools/src/release/readPlayerItems.ts` (depends on T018, T020, T022, T023)

**Checkpoint**: the body format, the rules and the fake world are ready; each has a green test

---

## Phase 3: User Story 1 - A deploy leaves a version, a tag and a list of what changed (Priority: P1) MVP

**Goal**: after a successful upload, `yarn deploy:website` records the release: the next version, an
annotated tag on the published commit pushed to GitHub, and a GitHub Release with the date, commit,
address, changes and player items; the output ends with the version.

**Independent Test**: `recordRelease` over the fake world with `v1.4.0` as the latest tag and two
pull requests since it: the call log shows tag, push, Release in that order, once each, the tag is on
the given commit, and the output ends with `Version: v1.5.0`. The hook test shows a successful deploy
calls `yarn release` once and a dry run never does.

### Tests for User Story 1 (write first, see them fail)

- [x] T025 [P] [US1] Test the arguments: `--commit <sha>` required, `--url` optional, a non-`http(s)` or empty `--url` means no address, an unknown flag, a repeated flag, a missing value and no arguments are usage errors with the text of `contracts/releaseCommand.md`, in `packages/tools/src/release/parseReleaseArguments.test.ts`
- [x] T026 [P] [US1] Adapter test: the git argv of `contracts/externalCalls.md` exactly (`fetch origin --tags --quiet`, the `for-each-ref` format, `ls-remote --tags origin refs/tags/v*` with the peeled lines, `rev-parse --verify <x>^{commit}`, `merge-base --is-ancestor` exit 0/1/other, `log --first-parent --reverse --format=...` with and without `from`, `diff-tree ... --diff-filter=A`, `show <sha>:<path>` missing maps to `undefined`, `tag -a <tag> <sha> -m <message>`, `push origin refs/tags/<tag>`) and that no call carries `--force`, `-f`, `--delete`, `-d` or `--tags` on a push, run from the repository root, in `packages/tools/src/release/adapters/gitClient.test.ts`
- [x] T027 [P] [US1] Adapter test: the `gh` argv of `contracts/externalCalls.md` exactly (`auth status`, `repo view --json nameWithOwner --jq .nameWithOwner`, `release view <tag> --json url,body` with `release not found` mapping to `undefined`, `release create <tag> --verify-tag --title <tag> --notes <body>` with no `--target`, `--draft`, `--prerelease` or `--latest`, the last stdout line as the address), in `packages/tools/src/release/adapters/ghClient.test.ts`
- [x] T028 [P] [US1] Test the success output: `Released v1.5.0: <address>` first and `Version: v1.5.0` last, exit 0, for a recorded outcome, in `packages/tools/src/release/formatReleaseOutcome.test.ts`
- [x] T029 [P] [US1] Test the planner for a new release: the latest tag is the highest by version, its commit is an ancestor of the published one, the changes are the range after it, the version is the bump by the largest change, in `packages/tools/src/release/planRelease.test.ts`
- [x] T030 [P] [US1] Test the record writer: the tag is annotated and made on the given commit (not on `origin/main`), pushed, and the Release is created only after the push with the body of `formatReleaseBody` (date from the fake clock, repository from `gh`, address, changes, player items), in `packages/tools/src/release/publishRecord.test.ts`
- [x] T031 [P] [US1] Flow tests over the fake world: `v1.4.0` latest and two pull requests since it give one tag, one push and one Release listing both with the date, commit and address (scenario 1); a patch then a minor gives a minor and resets the patch, a major beats a minor, a patch alone bumps the patch; the tag goes on the given commit even when the fake `origin/main` moved on; a missing address still tags and the Release says `not available`, in `packages/tools/src/release/recordReleaseNew.test.ts`
- [x] T032 [P] [US1] Hook test: build a temporary git repository with a local bare `origin` holding a `main` commit and the Vercel link file, copy `scripts/deployWebsite.sh` into it, put fake `gh` (answers the script's `local-ci`, check-runs and commits reads by URL), `yarn` (prints a deploy address for `dlx -q vercel@...`, records `release ...` with its arguments, exits with a code the test sets) and `vercel`-free binaries first on `PATH` (`packages/tools/src/release/deployHook/fakeBin.ts`), then assert: a successful deploy calls `yarn release --commit <sha> --url <address>` once, after the `Published` line, and exits 0; a failing `yarn release` exits 3 with its output last; `--dry-run`, a refused guard (no `Supabase Preview` check), a failed upload and `GITHUB_ACTIONS=true` never call it, in `packages/tools/src/release/deployHook/deployHook.test.ts`

### Implementation for User Story 1

- [x] T033 [P] [US1] Implement the arguments parser in `packages/tools/src/release/parseReleaseArguments.ts` (depends on T025)
- [x] T034 [P] [US1] Implement the one place that spawns processes (`runCommand`: file, args, cwd, captured output, exit code) and the failure helper (`commandFailure`) in `packages/tools/src/release/adapters/runCommand.ts` and `packages/tools/src/release/adapters/commandFailure.ts`
- [x] T035 [US1] Implement the `git` calls and their parsing in `packages/tools/src/release/adapters/gitClient.ts` (depends on T012, T026, T034)
- [x] T036 [US1] Implement the `gh` calls and their parsing in `packages/tools/src/release/adapters/ghClient.ts` (depends on T012, T027, T034)
- [x] T037 [US1] Implement `planRelease` for the new-release path (latest tag, ancestor check, changes, level, version) in `packages/tools/src/release/planRelease.ts` (depends on T016, T022, T029)
- [x] T038 [US1] Implement `publishRecord` (create the annotated tag, push it, then create the Release with `formatReleaseBody`) in `packages/tools/src/release/publishRecord.ts` (depends on T009, T030, T037)
- [x] T039 [US1] Implement `recordRelease` (sign-in check, tag fetch and reads, plan, items, publish, outcome) with the progress lines of `contracts/releaseCommand.md` in `packages/tools/src/release/recordRelease.ts` (depends on T024, T037, T038, T031)
- [x] T040 [US1] Implement the success output and exit code in `packages/tools/src/release/formatReleaseOutcome.ts` (depends on T028)
- [x] T041 [US1] Wire the real ports in `packages/tools/src/release/adapters/createReleaseDeps.ts` and write the entry `packages/tools/src/release/release.ts` (argument to `recordRelease`, print, set `process.exitCode`, run only when it is the entry file as `ship.ts` does), and add `"release": "tsx packages/tools/src/release/release.ts"` to `package.json` (depends on T033, T035, T036, T039, T040)
- [x] T042 [US1] Add the hook to `scripts/deployWebsite.sh` after the `Published` line and the CI summary block, exactly as in `contracts/releaseCommand.md` (`if ! $IN_CI; then (cd "$ROOT" && yarn release --commit "$SHA" --url "$URL") || exit 3; fi`) and nothing else (depends on T032, T041)

### Reports after PR #113 is on `main` (FR-003, plan "RED-120 and this plan")

If #113 has not merged when the rest of this story is done, stop here, ship the hook alone and do
these in a follow-up (or in this pull request after rebasing). Add no release call to `ship`.

- [x] T043 [US1] Rebase on `main` with PR #113 merged, run `yarn workspace @endzone/tools run test src/ship` for a green baseline, then update the ship tests first so they fail: `runDeployScript.test.ts` parses the last `Version: v1.5.0` line; `publishSite.test.ts` maps a deploy that exits 3 after a `Published` line to a stop at step `release` with the finishing command `yarn release --commit <full merge sha> --url <address>` and no second deploy call, while another non-zero exit stays the deploy stop; `formatShipReport.test.ts` shows a `Version` row between `Published` and `Deploy`; `runShipPublish.test.ts` exits 1 on a release stop and 0 with the version on success, in `packages/tools/src/ship/`
- [x] T044 [US1] Implement the ship changes: add `'release'` to `ShipStep` and `version` to `DeployResult` and to the published outcome in `packages/tools/src/ship/types.ts`; parse `Version:` in `packages/tools/src/ship/adapters/runDeployScript.ts`; the exit-3 stop in `packages/tools/src/ship/publishSite.ts`; the `Version` row in `packages/tools/src/ship/formatShipReport.ts`; `Version:` and an exit-3 case in `packages/tools/src/ship/testing/greenWorld.ts` (depends on T043)

**Checkpoint**: a deploy ends with a tag and a Release on the fake world, the hook is tested, and
`yarn release` runs; the first pull request's work could be tried on the scratch repository

---

## Phase 4: User Story 2 - A deploy that did not happen leaves no release, and a release that did not finish can be finished (Priority: P1)

**Goal**: a refused or failed deploy leaves no tag; a live deploy whose tag or Release failed says so,
names the version and the finishing command, exits non-zero, and the same command finishes it with no
second tag.

**Independent Test**: with the fake push failing, the output is the not-recorded block with exit 1;
rerunning with the push working creates the tag once and the Release; with the tag already on GitHub
and the Release failing, the retry makes only the Release.

### Tests for User Story 2 (write first, see them fail)

- [x] T045 [P] [US2] Flow tests over the fake world: a failing `pushTag` gives `notRecorded` at step `push` with the version, no Release call and the `Finish` command; a failing `createRelease` after a pushed tag gives step `release`; the retry with the tag present creates only the Release under the same version and no second tag (scenario 3); a local-only tag is pushed on the retry; GitHub holding the tag name on another commit stops at `collision` with no tag, push or Release call and no delete or force call (scenario 4); `gh` signed out stops at `sign-in` with nothing made; a failing tag fetch stops at `tags`; the highest tag not being an ancestor stops at `history`; each outcome names the version or `not chosen yet`, in `packages/tools/src/release/recordReleaseFailures.test.ts`
- [x] T046 [P] [US2] Test the not-recorded block of `contracts/releaseCommand.md`: first line `The site is published, but the release is not recorded.` (never starting with `Published `), `Version`, `Commit` (7 characters), `Step`, `Why`, a `Finish` line with the full SHA and the address (left out with none), exit 1, and the collision's local-tag note, in `packages/tools/src/release/formatReleaseFailure.test.ts`

### Implementation for User Story 2

- [x] T047 [US2] Extend `planRelease` with the `existing` plan (a tag on the commit) and the `diverged` plan in `packages/tools/src/release/planRelease.ts` (depends on T037, T045)
- [x] T048 [US2] Extend `publishRecord`: read `remoteTagCommits()` before tagging for the collision check, push a local-only tag, create only a missing Release (`readRelease` first), build a retry's body from `tagTime` and the previous tag by version, and turn each failure into its `notRecorded` step in `packages/tools/src/release/publishRecord.ts` (depends on T038, T047)
- [x] T049 [US2] Extend `recordRelease` to return `notRecorded` outcomes with the version once known and the finishing command in `packages/tools/src/release/recordRelease.ts` (depends on T039, T048)
- [x] T050 [US2] Implement the not-recorded block and its exit code in `packages/tools/src/release/formatReleaseFailure.ts` and use it from `packages/tools/src/release/release.ts` (depends on T041, T046, T049)

**Checkpoint**: failures after the upload are reported and finishable; the hook test already shows a
refused or failed deploy makes no call

---

## Phase 5: User Story 3 - Players read what is new on the About page (Priority: P2)

**Goal**: the About page shows "What's new" with the last 5 releases, a Version line from the latest,
reads them without a site deploy, and degrades silently; the account menu links to it.

**Independent Test**: render the About screen with 6 fake releases and see the newest 5 in order with
their items; render it with none and see today's page; the reader over a fake `fetch` shows one
request per 5 minutes; the menu's item has the link and the event.

### Tests for User Story 3 (write first, see them fail)

- [x] T051 [P] [US3] Test the GitHub read with an injected `fetch`: the request of `contracts/externalCalls.md` (URL with the repository variable or the default, the four headers, `cache: 'no-store'`, a 3-second signal); drafts, tags that are not `v<int>.<int>.<int>` and bodies `parseReleaseBody` rejects are dropped; no token makes no request; a non-200, a timeout and bad JSON give `[]` and one `[releases]` warning (and none for the missing token), in `packages/website/game/server/data/releases/fetchGithubReleases.test.ts`
- [x] T052 [P] [US3] Test the cache with a `now` argument: results sorted newest version first (`v1.10.0` above `v1.9.0`); two reads inside 5 minutes make one request; a read after 5 minutes makes another; a failed read is `[]` and is not retried for 60 seconds but is after; `forgetLatestReleases` clears it, in `packages/website/game/server/data/releases/getLatestReleases.test.ts`
- [x] T053 [P] [US3] Test `gamePaths.aboutWhatsNew` is `/play/about#whats-new` and `WHATS_NEW_ANCHOR` is `whats-new`, in `packages/website/game/navigation/gamePaths.test.ts`
- [x] T054 [P] [US3] Test the date format: `2026-11-25T23:59:59Z` is `Nov 25, 2026` whatever the machine's time zone, in `packages/website/game/screens/aboutScreen/formatReleaseDate.test.ts`
- [x] T055 [P] [US3] Test the section: version, date and items as text, the section's `id` is the anchor, a `<b>` in an item stays text, in `packages/website/game/screens/aboutScreen/components/whatsNewSection/whatsNewSection.test.tsx`
- [x] T056 [P] [US3] Test the About screen with fake releases: the 5 newest of 6, in the given order, with their items (scenario 1); a release of two titles and `Fixes and improvements` shows exactly those and no number, commit, `RED-n` key or Portuguese title (scenario 2); fewer than 5 shows those; none or unreadable shows no section, no heading, no Version line and no error text (scenarios 4 and 5); the Version line is the first release's `1.5.0` and never `1.0.0` (scenario 6); the rest of the page (About the Game, Technical Details' other lines, the Back buttons) is unchanged, in `packages/website/game/screens/aboutScreen/aboutScreen.test.tsx`
- [x] T057 [P] [US3] Test the page with `getLatestReleases` mocked: it passes the list to `AboutScreen`, awaits `connection()` before reading, and renders without the section when the list is empty, in `packages/website/app/play/about/page.test.tsx`
- [x] T058 [P] [US3] Add to the account menu test: once open, the `What's new` item is after Profile, its `href` is `/play/about#whats-new`, and clicking it sends `feature_used` with `{ feature: 'header.whats_new_link' }`, in `packages/website/game/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.test.tsx`

### Implementation for User Story 3

- [x] T059 [P] [US3] Define the reader's types in `packages/website/game/server/data/releases/types.ts`
- [x] T060 [US3] Implement the GitHub read (the request, the 3-second limit, the filtering and the parse with `parseReleaseBody`, importing `server-only`) in `packages/website/game/server/data/releases/fetchGithubReleases.ts` (depends on T011, T051, T059)
- [x] T061 [US3] Implement the sorted, cached `getLatestReleases` and `forgetLatestReleases` in `packages/website/game/server/data/releases/getLatestReleases.ts`, with the 5-minute and 60-second constants named (depends on T007, T052, T060)
- [x] T062 [P] [US3] Add `WHATS_NEW_ANCHOR` and `aboutWhatsNew` in `packages/website/game/navigation/gamePaths.ts` (depends on T053)
- [x] T063 [P] [US3] Implement the date format in `packages/website/game/screens/aboutScreen/formatReleaseDate.ts` (depends on T054)
- [x] T064 [US3] Implement `WhatsNewSection` in `packages/website/game/screens/aboutScreen/components/whatsNewSection/whatsNewSection.tsx`, following the artboards (depends on T003, T055, T062, T063)
- [x] T065 [US3] Update `AboutScreen`: the `releases` prop (type in `packages/website/game/screens/aboutScreen/types.ts`), the section with the first `WHATS_NEW_LIMIT` (5), the Version line from `releases[0]` only when there is one, no `APP_VERSION` import, the file within 200 lines, in `packages/website/game/screens/aboutScreen/aboutScreen.tsx` (depends on T056, T064)
- [x] T066 [US3] Make `packages/website/app/play/about/page.tsx` async: `await connection()` (with the comment for why: the cache reads the clock), `getLatestReleases()`, pass the list down (depends on T057, T061, T065)
- [x] T067 [P] [US3] Add the `What's new` item after Profile in `packages/website/game/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx` and the entry `'header.whats_new_link': "The account menu's link to What's new"` in `packages/website/lib/analytics/featureCatalog.ts` (depends on T003, T058, T062)
- [x] T068 [P] [US3] Remove `APP_VERSION` from `packages/shared/src/constants/app.ts` once nothing reads it (`grep -rn APP_VERSION packages` is empty) (depends on T065)
- [x] T069 [P] [US3] Document `GITHUB_RELEASES_TOKEN` and `GITHUB_RELEASES_REPO`, empty, in `.env.example`
- [x] T070 [P] [US3] Add the optional header line to `.specify/templates/overrides/spec-template.md` after `**Input**`, as a single-line HTML comment that explains `**Player notes**: none` (for tooling or other work no player sees) without starting a line with it (depends on T017)

**Checkpoint**: the About page and the menu work on a fake read; the Version line and the section
follow the latest release; an unreadable read is today's page

---

## Phase 6: User Story 4 - Deploying the same commit again keeps its version (Priority: P2)

**Goal**: a commit that already has a release gets no new version, tag or record; a commit a later
release already holds writes nothing.

**Independent Test**: with the fake world where the published commit carries `v1.4.1` and its Release
exists, the run makes no tag, push or Release call and prints `Already released as v1.4.1`.

### Tests for User Story 4 (write first, see them fail)

- [x] T071 [P] [US4] Flow tests: a commit with its tag and Release makes no write call and prints `Already released as v1.4.1` with `Version: v1.4.1` (scenario 1); two runs on one commit give one tag and one Release (SC-004); a commit that is an ancestor of a tagged one writes nothing and prints `Commit abc1234 is already part of v1.5.0; nothing to record.`, in `packages/tools/src/release/recordReleaseAgain.test.ts`
- [x] T072 [P] [US4] Add the `Already released as` and `already part of` outputs to `packages/tools/src/release/formatReleaseOutcome.test.ts`

### Implementation for User Story 4

- [x] T073 [US4] Add the `covered` plan (the lowest-version tag on a descendant of the commit) to `packages/tools/src/release/planRelease.ts` and the `alreadyReleased` and `covered` outcomes to `packages/tools/src/release/recordRelease.ts` (depends on T047, T049, T071)
- [x] T074 [US4] Print the two outputs in `packages/tools/src/release/formatReleaseOutcome.ts` (depends on T040, T072, T073)

**Checkpoint**: running the deploy again is quiet and safe

---

## Phase 7: User Story 5 - The owner reads what changed between two deploys (Priority: P2)

**Goal**: each Release holds exactly the pull requests merged after the previous tag and up to its
own, with a comparison link; a commit with no number appears with its short SHA.

**Independent Test**: build two consecutive releases on the fake world and check that the second's
`Changes` holds only the commits after the first's tag.

### Tests for User Story 5 (write first, see them fail)

- [x] T075 [P] [US5] Flow tests: `v1.4.0` then `v1.4.1` over one history: `v1.4.1`'s `Changes` are exactly the commits after `v1.4.0`'s and up to its own, oldest first, with a `Compare` link `v1.4.0...v1.4.1` (scenario 1); a main commit with no number shows `abc1234 <subject as written>` (scenario 2); a subject ending `- #106` gets number 106; the list never holds a commit of an earlier release, in `packages/tools/src/release/recordReleaseChanges.test.ts`

### Implementation for User Story 5

- [x] T076 [US5] Make T075 pass; the code is in `parseCommitSubject.ts`, `readChanges.ts` and `formatReleaseBody.ts`, so the fix, if any, is a single-file change there (depends on T075)

**Checkpoint**: a Release answers "what changed since the last deploy"

---

## Phase 8: User Story 6 - The first release starts from today's number (Priority: P3)

**Goal**: with no `v*` tag the first deploy starts from `1.0.0`, lists only its own change and says
earlier history is not covered.

**Independent Test**: run the flow on a fake world with a long history and no tag: the version is the
next after `1.0.0` by the rule and `Changes` holds one commit and the earlier-history line.

### Tests for User Story 6 (write first, see them fail)

- [x] T077 [P] [US6] Flow tests: no tag and a `feat` commit gives `v1.1.0`, a `fix` gives `v1.0.1`, a `RED-n:` title gives `v1.1.0`; `Changes` holds the published commit only (not the 600 before it) and the `Earlier history is not covered by this release.` line; no `Compare` line; the progress line says `no tag yet, starting from 1.0.0`, in `packages/tools/src/release/recordReleaseFirst.test.ts`

### Implementation for User Story 6

- [x] T078 [US6] Make T077 pass in `packages/tools/src/release/planRelease.ts` (no tag: previous is none, level from the one commit) and `packages/tools/src/release/recordRelease.ts` (the progress line); `readChanges` and `formatReleaseBody` already carry the one-commit range and the note (depends on T037, T077)

**Checkpoint**: the first real deploy is safe to run

---

## Phase 9: Polish and Cross-Cutting

**Purpose**: docs, the revert check, the full suites, the browser check

- [x] T079 [P] Document in `README.md` (Deployment, a "Releases" subsection after "Publishing the site again, or rolling it back"): where releases are read (tags and GitHub Releases, and the About page), how the version is chosen (the PR title rules and the `1.0.0` start), the finishing command (`yarn release --commit <sha> --url <address>`), the `**Player notes**: none` line, that the record states what was published and not what is live (a Vercel rollback is not recorded), and the `GITHUB_RELEASES_TOKEN` setup with its expiry; leave RED-120's `yarn ship` wording as it is
- [x] T080 [P] Update `CLAUDE.md`: the Workflow bullet on publishing (every publish also records a release; the finishing command), a `yarn release --commit <sha>` line in Common Commands, the tools workspace description (the release step), and the `**Player notes**: none` header line for tooling specs (RED-120's wording stays; keep both texts if #113 is merged)
- [x] T081 Prove each test: run the revert check table of `specs/121-release-versioning/quickstart.md` (remove the behaviour, see the named test fail, restore, see it pass) and record the failing test names in the pull request description
- [x] T082 Run the full suites at the tip: `yarn test` (tools, shared and website, the three Vitest projects), `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`, and fix only what this change caused
- [x] T083 Confirm the About page builds under `cacheComponents` (the `connection()` call and the cache's clock): run `yarn build:website` with the local env and read that `/play/about` prerenders with no "current time" or "uncached data outside Suspense" error; then `yarn ci:local` on the pushed head, which runs the build and every suite
- [x] T084 Measurement (constitution VI): confirm `header.whats_new_link` is in `packages/website/lib/analytics/featureCatalog.ts` and sent next to `header.profile_link` with its test, that `packages/website/lib/analytics/catalogCoverage.test.ts` is green, that no dashboard or event file changed (the "Recursos usados" chart in `engagementDashboard.ts` counts every catalog feature), and that `/sync-dashboards` is not needed after the merge
- [x] T085 Confirm the change's edges with `git diff origin/main`: `scripts/deployWebsite.sh` differs by the hook only; no `package.json` `version` changed (six at `1.0.0`); no `CHANGELOG.md`, workflow, migration or table added; no file in another ticket's `specs/` folder; no `.worktrees`, `reviews/` or tooling file staged; every hunk maps to a task above
- [ ] T086 Run `specs/121-release-versioning/quickstart.md` sections 2 to 4: the automated commands, the release step against a scratch repository, and the About page, the menu and the failure state in the Orca browser against the four artboards (phone and light theme included, screenshots beside each artboard), recording pass or fail with the evidence for the pull request; delete the scratch repository and the local variables afterwards
- [ ] T087 Hand the owner the quickstart section 1 list before the merge: create the read-only token and add `GITHUB_RELEASES_TOKEN` to Vercel Production before the publish that ships this, add `**Player notes**: none` to `specs/120-ship-command/spec.md` in PR #113, and decide where the `ship` edits ship (T043 and T044)

---

## Dependencies and Execution Order

### Phase dependencies

- **Setup (Phase 1)**: starts immediately; T003 (the artboards) is needed by T064 and T067.
- **Foundational (Phase 2)**: depends on Setup; blocks every story. Inside it, shared (T004 to T011)
  and tools (T012 to T024) can proceed in parallel after T004 and T005, with tests before code.
- **User stories (Phase 3 onward)**: depend on Foundational.
  - **US1** (P1) is the MVP; **US2** (P1) extends the same files (`planRelease.ts`, `publishRecord.ts`,
    `recordRelease.ts`), so it follows US1.
  - **US3** (P2) is independent of US1 and US2 apart from the shared parser (T011) and version helper
    (T007); it can run in parallel with them by another hand. Its tests use fakes, so it does not wait
    for a real Release.
  - **US4** follows US2 (it extends the same plan); **US5** and **US6** are tests over US1's code and
    can start after US1.
- **Polish** needs every story. T043 and T044 wait for PR #113 on `main`.

### Within each story

- Tests are written and seen failing before the code they cover.
- Ports and adapters before the flow; the flow before the entry; the entry before the hook (T042).
- The hook (T042) is the only edit to `scripts/deployWebsite.sh`, made after its test (T032) fails.

### Parallel opportunities

- T002 and T003 in Setup; T004 to T006 and T012 and T013 in Foundational.
- All test tasks of one story marked [P] (different files).
- US3's site tasks (T051 to T058) and US1's adapter tests (T026, T027) are on different workspaces.

### Parallel example: User Story 3 tests

```text
Task: "Test the GitHub read in packages/website/game/server/data/releases/fetchGithubReleases.test.ts"
Task: "Test the cache in packages/website/game/server/data/releases/getLatestReleases.test.ts"
Task: "Test the About screen in packages/website/game/screens/aboutScreen/aboutScreen.test.tsx"
Task: "Test the account menu item in accountMenu.test.tsx"
```

## Implementation Strategy

### MVP first (User Stories 1 and 2)

1. Setup, then Foundational.
2. US1: a deploy ends with a tag and a Release; stop and check it on the scratch repository
   (quickstart section 3).
3. US2: failures are reported and finishable. These two are the whole issue's record.

### Incremental delivery

1. Add US3: the About page and the menu, checked in the Orca browser against the artboards
   (preview for the owner before going on, as the workflow asks).
2. Add US4, US5 and US6: safe reruns, the changes list and the first release.
3. Polish, the revert check and the full suites, then the owner's token step before the publish.

## Notes

- [P] tasks = different files, no dependency.
- Each task names its files; each hunk of the diff maps to a task or an FR.
- Verify each test fails before its implementation, and again by the revert check.
- Never edit `spec.md`, `quickstart.md` or `contracts/` to fit the code; a scope change is the
  owner's and is drafted as an amendment instead.
