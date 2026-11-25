# Implementation Plan: Every Site Deploy Gets a Version, a Changelog Entry and a Tag

**Branch**: `lpansarini/red-121-ferramentas-versao-changelog-e-tag-a-cada` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/121-release-versioning/spec.md`

## Summary

Every `yarn deploy:website` (and so every `yarn ship`) that uploads the site ends by recording a
release: an annotated git tag `v<major>.<minor>.<patch>` on the published commit, pushed to
GitHub, and a GitHub Release for that tag. Nothing is written to `main`; the Releases are the
changelog. The game's About page then shows the last 5 releases as "What's new", read from those
same Releases.

- **The release step**: a tested TypeScript program in `packages/tools/src/release/`, run as
  `yarn release --commit <sha> --url <address>`, with its outside calls (`git`, `gh`, the clock)
  injected, the way RED-120's `packages/tools/src/ship/` does. It reads the `v*` tags, decides the
  version from the pull request titles since the latest tag (largest change wins), tags, pushes
  and creates the Release. It is idempotent: the same command finishes a record that failed halfway
  and does nothing for a commit that is already released (research R1, R2, R6, R7).
- **The deploy hook**: the only change to `scripts/deployWebsite.sh`: after the `Published ...`
  line, outside CI, it runs `yarn release` and exits 3 when that fails. A dry run, a refusal or a
  failed upload exits before it (research R3).
- **What players read**: the release step fixes the player-facing items when it records the
  release, from the English title of each `specs/NNN-slug/spec.md` a squash commit **adds**
  (opt-out: `**Player notes**: none`), and writes them under a `## For players` heading in the
  Release body. A body format shared by writer and reader lives in `@endzone/shared`, with a
  round-trip test (R4, R5).
- **FR-020, the mechanism**: the site reads the Releases from GitHub's REST API, server-side, with
  a read-only fine-grained token in the Vercel environment (`GITHUB_RELEASES_TOKEN`), kept in
  memory for 5 minutes per server instance, like `isGameOpen` keeps the game flag. No store, no
  table, no workflow, and no write credential on the owner's machine. The one owner step is
  creating that token and adding it to Vercel before the deploy that ships this (R8).
- **About page and account menu**: the page (a server component) reads the releases and passes
  them to the client `AboutScreen`, which gets a "What's new" section and a Version line from the
  latest release (no more `APP_VERSION`); the account menu gets a "What's new" item next to Profile
  that links to `/play/about#whats-new`, counted as `feature_used` `header.whats_new_link` (R9, R10).
- **RED-120**: `yarn ship` is on PR #113, not merged. The hook and the release step land
  independently of it. What changes in `ship` once #113 is on `main` is listed under
  "RED-120 and this plan" below.

## Technical Context

**Language/Version**: TypeScript 5 on Node 24 (`engines >=24.18.0`); the release step runs with
`tsx` 4.21 (root devDependency) from a root `release` script; the site is Next 16.4 with React 19 and
`cacheComponents: true`.

**Primary Dependencies**: none new. `node:child_process`, `node:fs` (tests), the `gh` CLI and `git`
on the owner's machine (as `deployWebsite.sh` already assumes), the global `fetch` on the site.

**Storage**: none. Git tags and GitHub Releases are the record; the site keeps the last read in
module memory with an expiry. No database table, no migration, no file in the repository.

**Testing**: Vitest 3. In `@endzone/tools`: the rule functions, the flow over a fake git, fake
GitHub and fake clock, the adapters' argv, and the deploy hook run against `deployWebsite.sh` with
fake `gh`, `yarn` and `vercel` on `PATH` in a temporary repository. In `@endzone/shared`: the body
format and version helpers. In `@endzone/website`: the `server` project (the GitHub read and its
cache, with an injected `fetch`), and the `game` project (About screen, About page, account menu).
No test calls GitHub or Vercel.

**Target Platform**: the owner's macOS terminal (release step and hook); Vercel's Node runtime (the
read); the browser (the About page and the menu).

**Project Type**: a CLI in the tools workspace of a Yarn monorepo, plus a screen change in the
Next.js site.

**Performance Goals**: a page view never calls GitHub more than once per instance per 5 minutes; a
read that stalls is cut at 3 seconds and the page renders without the section. The release step
adds one `git fetch`, one `ls-remote`, one `git log`, a `git diff-tree` and a `git show` per
change, and two `gh` calls to a deploy that takes minutes already.

**Constraints**:

- `scripts/deployWebsite.sh` differs by the release call only (SC-006); `main` receives no commit
  from a deploy; no workflow and no table (FR-027).
- A tag is never moved, deleted or force-pushed by the code (FR-008).
- The release step never reaches Supabase (constitution V); the site never sends the token to the
  browser and never reads GitHub on a page view.
- Files follow `docs/STYLE_GUIDE.md`: camelCase, named for one job, no `index`, no barrels, types in
  `types.ts` (or `types/` in shared), components 200 lines, services 150, utils 100, tests 300.
- The release step cannot import from `packages/tools/src/ship/` (not on `main` yet); it carries
  its own `runCommand` (R11).

**Scale/Scope**: one maintainer, a few deploys a week; a handful of players' page views a minute at
most. About 45 source files with their tests across four workspaces.

## Constitution Check

_GATE: passed before Phase 0 research; re-checked after Phase 1 design._

| Principle                                          | Verdict | How the plan meets it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I. Spec-driven from Linear                         | Pass    | Branch and `specs/121-release-versioning/` come from RED-121; the spec's Original Issue copies it. Every task names its FR or story. Two issue scope lines (the version in `package.json`, `CHANGELOG.md`) are replaced by the owner's recorded decision (spec FR-001), not by the plan. Two small readings of the spec are flagged in research R7 and R12 and in "Open points". Removing `APP_VERSION` is the other half of FR-019 (it only fed this screen).                                                     |
| II. Tested rules (non-negotiable)                  | Pass    | Tests come first in every story and each must be seen failing before its code. The revert check (a table in quickstart.md) removes each behaviour and names the test that must fail, as FR-024 asks; the full `yarn test` of every touched workspace runs before the commit. The hook has its own test through fake binaries on `PATH`. The statistical-band rule does not apply: nothing here is probabilistic.                                                                                                   |
| III. Code organization                             | Pass    | camelCase folders and files named for one job, no `index`, no barrel, types in their own file (`types.ts`, `types/releaseNotes.ts` in shared), within size limits. The entry is `release.ts`, named for the unit, like `ship.ts`. Comments only for a non-obvious why (the `connection()` call, the `Player notes` regex).                                                                                                                                                                                         |
| IV. Server-authoritative, deterministic simulation | N/A     | Touches no game rule, simulation or field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| V. Isolated environments and versioned data        | Pass    | No database access and no migration. The release step reaches GitHub (and the site reaches GitHub) only; nothing reaches Supabase, and no write credential for a store is placed on a developer machine. The mechanism for FR-020 was chosen because it needs none (R8).                                                                                                                                                                                                                                           |
| VI. Measured features                              | Pass    | The spec's Measurement section says no new event, by decision, and why. One `feature_used` entry, `header.whats_new_link`, goes into `featureCatalog.ts` and is sent next to `header.profile_link`. The "Recursos usados" chart in `engagementDashboard.ts` counts `feature_used` broken down by `feature` for the whole catalog, so the entry shows on it with no dashboard edit; `catalogCoverage.test.ts` checks events and non-blank descriptions only. No `/sync-dashboards` is needed after the merge (R10). |

Re-check after design: unchanged. The one deliberate cost is the second `runCommand` (R11); the
release step's file count is bigger than `ship`'s because the rules (subject, version, spec
header, items, body) are small pure files, each tested alone.

## Project Structure

### Documentation (this feature)

```text
specs/121-release-versioning/
├── plan.md              # This file
├── research.md          # Decisions and alternatives (R1 to R13)
├── data-model.md        # Release, Change, Item, VersionTag, the outcomes, the site's read model
├── quickstart.md        # Automated commands, revert check, owner's one-time step, browser check
├── contracts/
│   ├── releaseCommand.md    # yarn release: arguments, exit codes, output lines; the deploy hook and its exit 3
│   ├── releaseBody.md       # The GitHub Release body: sections, lines, the reader's rules
│   ├── externalCalls.md     # Every git and gh call, exactly, and the GitHub read the site makes
│   └── siteReleaseNotes.md  # getLatestReleases, the About screen's props, the menu item, the anchor
├── checklists/
│   └── requirements.md  # Written by /speckit-specify
├── spec.md
└── tasks.md             # Written by /speckit-tasks
```

### Source Code (repository root)

Every path exists or is new in the right folder.

```text
package.json                                          # + "release": "tsx packages/tools/src/release/release.ts"
scripts/deployWebsite.sh                              # + the hook: yarn release after the Published line, outside CI
.env.example                                          # + GITHUB_RELEASES_TOKEN, GITHUB_RELEASES_REPO (documented, empty)
README.md                                             # Deployment: Releases (where read, how the version is chosen, the finishing command)
CLAUDE.md                                             # Workflow bullet, Common Commands, tools description
.specify/templates/overrides/spec-template.md         # + the optional "**Player notes**: none" header line

packages/shared/src/
├── types/releaseNotes.ts                             # ReleaseBodyInput, ChangeLine, ReleaseSummary
├── constants/releaseNotes.ts                         # headings, "Fixes and improvements", the first-release note
├── constants/app.ts                                  # - APP_VERSION (only the About screen read it)
└── utils/
    ├── versionTag.ts (+ .test.ts)                    # parse "v1.4.0", compare, format
    ├── formatReleaseBody.ts (+ .test.ts)             # the Release body the release step writes
    └── parseReleaseBody.ts (+ .test.ts)              # what the site reads back; round trip with the writer

packages/tools/src/release/
├── release.ts                                        # Entry: arguments, wiring, prints, exit code
├── types.ts                                          # ReleaseDeps (ports), Change, Plan, ReleaseOutcome
├── parseReleaseArguments.ts (+ .test.ts)             # --commit, --url
├── parseCommitSubject.ts (+ .test.ts)                # PR number, title, major/minor/patch
├── nextVersion.ts (+ .test.ts)                       # largest change, bump, 1.0.0 baseline
├── parseSpecHeader.ts (+ .test.ts)                   # English title and the Player notes opt-out
├── readChanges.ts (+ .test.ts)                       # first-parent commits since the previous tag
├── readPlayerItems.ts (+ .test.ts)                   # items and the "Fixes and improvements" flag
├── planRelease.ts (+ .test.ts)                       # new, existing, covered or history error
├── recordRelease.ts                                  # The flow: plan, tag, push, Release; failure outcomes
├── publishRecord.ts (+ .test.ts)                     # tag, push and Release calls, collision check
├── formatReleaseOutcome.ts (+ .test.ts)              # Success lines and exit code per outcome
├── formatReleaseFailure.ts (+ .test.ts)              # The not-recorded block, its finishing command, exit 1
├── recordReleaseNew.test.ts                          # US1 flow tests
├── recordReleaseFailures.test.ts                     # US2 flow tests
├── recordReleaseAgain.test.ts                        # US4 flow tests
├── recordReleaseChanges.test.ts                      # US5 flow tests
├── recordReleaseFirst.test.ts                        # US6 flow tests
├── adapters/
│   ├── createReleaseDeps.ts                          # Wires the real ports
│   ├── gitClient.ts (+ .test.ts)                     # git calls and their parsing
│   ├── ghClient.ts (+ .test.ts)                      # gh calls and their parsing
│   ├── runCommand.ts                                 # the one place child_process is used here
│   └── commandFailure.ts                             # throws the command's stderr
├── deployHook/
│   ├── deployHook.test.ts                            # runs scripts/deployWebsite.sh with fake binaries on PATH
│   └── fakeBin.ts                                    # builds the temporary repository and the fake gh, yarn
└── testing/
    ├── fakeReleaseDeps.ts                            # in-memory git (history, tags, remote) and GitHub, fake clock
    └── fakeReleaseDeps.test.ts

packages/website/
├── app/play/about/page.tsx                           # reads the releases (after connection()), passes them down
├── app/play/about/page.test.tsx
├── game/navigation/gamePaths.ts (+ gamePaths.test.ts)  # + WHATS_NEW_ANCHOR and aboutWhatsNew
├── game/server/data/releases/
│   ├── types.ts
│   ├── fetchGithubReleases.ts (+ .test.ts)           # the REST call, the 3 s limit, the parse
│   └── getLatestReleases.ts (+ .test.ts)             # 5-minute memory cache, 60-second failure cache
├── game/screens/aboutScreen/
│   ├── aboutScreen.tsx                               # + props, the section, the Version line
│   ├── aboutScreen.test.tsx
│   ├── types.ts
│   ├── formatReleaseDate.ts (+ .test.ts)
│   └── components/whatsNewSection/whatsNewSection.tsx (+ .test.tsx)
├── game/components/gameShell/components/gameHeader/components/accountMenu/
│   ├── accountMenu.tsx                               # + the What's new item
│   └── accountMenu.test.tsx
└── lib/analytics/featureCatalog.ts                   # + 'header.whats_new_link'
```

**Structure Decision**: the release step is a folder in the existing `@endzone/tools` workspace,
beside `ship/` (no new workspace, package or config; `yarn test`, `yarn ci:local` and
`.husky/pre-push` already run that workspace). The body format and version helpers are in
`@endzone/shared`, the one package both the tools and the site already depend on, so the writer and
the reader cannot drift (R4). The site's read is under `game/server/data/` where the other server
readers (`getHub`, `getRoster`) are. Nothing is added under `app/` but the page's own change.

## RED-120 and this plan

`yarn ship` (PR #113, `packages/tools/src/ship/`, spec `specs/120-ship-command/`) runs
`yarn deploy:website` as a child process, parses its `Published <sha>: <url>` line and prints a
report. This plan reuses its patterns (injected ports, a fake world with a call log, a fake clock,
the entry file that runs only when it is the entry, `tsx` from a root script) and does not import
its code.

Lands independently of #113:

- `scripts/deployWebsite.sh` hook, `packages/tools/src/release/`, `packages/shared` changes, the
  site changes, docs, template. If #113 is not merged, `yarn ship` already works with the hook:
  a release failure exits the script with 3, `ship` reports it as a deploy stop and its last-10-lines
  tail holds the release step's own message with the finishing command.

Changes in `ship` once #113 is on `main` (tasks T043 and T044, the "after #113" block of User Story 1):

1. `types.ts`: `ShipStep` gains `'release'`; `DeployResult` gains `version: string | undefined`;
   the published outcome gains `version`.
2. `adapters/runDeployScript.ts`: also parses the release step's last line `Version: v1.5.0`.
3. `publishSite.ts`: a deploy that exits 3 after a `Published` line is not a deploy failure: it
   stops at step `release`, says the site is published, and gives
   `yarn release --commit <full sha> --url <address>` as the next step (no second deploy).
4. `formatShipReport.ts`: a `Version` row between `Published` and `Deploy`.
5. The tests of those four files and the fake world's deploy output (`greenWorld.ts`), which get
   `Version:` and the exit-3 case.

`ship` keeps `deployWebsite.sh`'s behaviour; it adds no release call of its own (FR-003). Both PRs
touch `package.json` (the scripts block), `README.md` (Deployment) and `CLAUDE.md` (Workflow,
Common Commands, tools description): the second to merge rebases and keeps both wordings (FR-026).
The `**Player notes**: none` line in `specs/120-ship-command/spec.md` belongs to PR #113 (another
ticket's folder); it is an owner step, listed in quickstart.md.

## Open points

Neither blocks the plan; both are the owner's to override.

1. **Where the `ship` edits ship.** Default: in this pull request, after rebasing on `main` once #113
   merged; if this one is ready first, they go in a follow-up pull request and the deploy hook
   ships alone meanwhile (FR-003 allows it).
2. **Finishing a commit an older release already covers** (R7): the command reports it as covered
   by that release and writes nothing, instead of tagging it out of order. The spec's edge case
   says the finishing command "works for any published commit"; this is the reading that keeps one
   change in one release.

## Complexity Tracking

No Constitution Check violation to justify.

Two deliberate costs: `release/adapters/runCommand.ts` repeats about 30 lines of
`ship/adapters/runCommand.ts` because #113 is not on `main` and the two must not depend on each
other before it is (R11); and the hook test runs `bash` over a temporary repository with fake
binaries, the only way to test the shell without a harness the repository does not have (R3).
