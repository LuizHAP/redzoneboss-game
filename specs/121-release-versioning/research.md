# Research: Versions, Tags, Releases and the Game's "What's new"

Each decision names what was read in the code, so the build does not rediscover it.

## R1. Shell or TypeScript for the release step

- **Decision**: TypeScript in `packages/tools/src/release/`, run by `tsx` from a root
  `"release": "tsx packages/tools/src/release/release.ts"` script, with `git`, `gh` and the clock
  as injected ports and a thin entry that wires the real ones. `deployWebsite.sh` only calls it.
- **Rationale**: FR-005 asks for a tested program, not more shell. The step parses `git log`
  output, decides a version from titles and builds a Markdown body; those are plain functions in
  TypeScript and need no stubbing of `jq` (the repository has none; `deployWebsite.sh` uses only
  `gh --jq`). RED-120 made the same choice for the same reasons (its research R1): `tsx` is a root
  devDependency, `packages/tools` runs under `yarn test`, `yarn ci:local` ("Run Tests: @endzone/tools")
  and `.husky/pre-push`, and `lint:arch` already covers `packages/tools/src`.
- **Alternatives considered**:
  - More bash in `deployWebsite.sh`: FR-005 forbids it, the script would differ by far more than the
    call (SC-006), and no script under `scripts/` has a test today. Rejected.
  - A new workspace or `scripts/release/` at the root: no workspace would run its tests (root
    `yarn test` is `--exclude redzone-boss` on purpose). Rejected.
  - Code in `packages/website/scripts/` (where `checkLiveSite` is): that Vitest setup is the site's;
    the release has nothing to do with it. Rejected.

## R2. Where the counter lives and how the step stays safe to repeat

- **Decision**: the `v<major>.<minor>.<patch>` tags are the only counter. The step runs
  `git fetch origin --tags`, reads the local tags (which, after the fetch, include every remote one
  and any tag a failed push left only here) and `git ls-remote --tags origin 'refs/tags/v*'` for
  what GitHub holds. Tags that do not match the pattern are ignored. With none, the starting point
  is `1.0.0`.
- **Rationale**: FR-006 says no file is the source of the number. Fetching first means two machines
  agree. Reading the local list as well as the remote one is what lets a retry find a tag that was
  created but not pushed. `ls-remote` is read again just before the tag is created: a remote tag with
  the same name on another commit is the collision of User Story 2 scenario 4, and the step stops
  without touching anything.
- **Alternatives considered**:
  - Reading only `gh api repos/{owner}/{repo}/tags`: would miss a local-only tag and adds a second
    parser for no gain. Rejected.
  - Reading the highest `v*` Release instead of the tag: a tag with a failed Release would be
    ignored and its number reused. Rejected.
  - Deleting the local tag when the push is rejected: FR-008 says never delete a tag. The step
    leaves it and prints what to fix by hand (`git tag -d vX`, then the finishing command).
- **Same commit, same version (FR-009, US4)**: the step first looks for a tag on the published
  commit. Found: the version is that tag. If GitHub also holds the tag and the Release, it prints
  `Already released as v1.4.1` and makes no write. If the tag is local only it is pushed; if the
  Release is missing it is created (this is how the finishing command works, FR-012, FR-013). No new
  version is ever made for a commit that has a tag.

## R3. The deploy hook and how it is tested

- **Decision**: in `scripts/deployWebsite.sh`, after `echo "Published ${SHA:0:7}: $URL"` and the CI
  summary block, add

  ```bash
  if ! $IN_CI; then
    (cd "$ROOT" && yarn release --commit "$SHA" --url "$URL") || exit 3
  fi
  ```

  The dry run `exit 0`s earlier in the script, every refusal `exit 1`s earlier, and a failed upload
  stops under `set -e` before the `Published` line, so the hook is reached only by a successful
  upload (FR-002, FR-014). Exit code 3 means "published, not recorded"; the script's own refusals keep
  exit 1.

- **Rationale**: `SHA` and `URL` are exactly the facts FR-004 asks for and no re-read of
  `origin/main` happens. Outside CI only: the "Publish site" job has `contents: read` and Actions
  does not run (spec assumption), so the release is not part of that path. A distinct code lets
  `yarn ship` name the step (R13) without parsing prose, and costs the script nothing else.
- **Test**: `packages/tools/src/release/deployHook/deployHook.test.ts` copies
  `scripts/deployWebsite.sh` into a temporary git repository (with a bare local `origin` holding a
  `main` commit and a fake Vercel link file) and runs it with `bash`, with fake `gh`, `yarn` and
  `git`-independent binaries first on `PATH`: the fake `gh api` answers the script's four reads from
  canned lines (`local-ci` success, a check run list with `Supabase Preview`), the fake `yarn` prints a
  deploy address for `yarn dlx -q vercel@...` and records `yarn release ...` calls in a file, with an
  exit code the test sets. Cases: a successful deploy calls `yarn release` once with the published
  commit and address and exits 0; a failing release exits 3; `--dry-run`, a refused guard
  (`Supabase Preview` missing), a failed upload and `GITHUB_ACTIONS=true` never call it.
- **Alternatives considered**:
  - bats: not installed, a new dependency. Rejected.
  - Making the script sourceable and testing a function: the script would differ by more than the
    call, and `set -euo pipefail` plus its top-level flow make it fragile to source. Rejected.
  - Only testing `release.ts` and the diff by eye: FR-024 asks for a test of the hook. Rejected.
  - The hook inside `ship` only: a direct `yarn deploy:website` would not be recorded (spec, US1
    scenario 3). Rejected.
- **Cost**: the fake `gh` must answer by URL; it is a case statement of about 20 lines. If the
  script's guards change later, this test's canned answers are the thing to update.

## R4. One format, two readers: where the Release body is defined

- **Decision**: `@endzone/shared` holds `formatReleaseBody` (used by the release step),
  `parseReleaseBody` (used by the site), the version helpers (`parseVersionTag`, `compareVersions`)
  and the constants (`## For players`, `Fixes and improvements`), as flat files in `utils/`, `types/`
  and `constants/` (the folder's existing shape, imported as `@endzone/shared/utils/<name>`).
  The body's exact lines are in `contracts/releaseBody.md`; a round-trip test (format then parse)
  keeps the two from drifting.
- **Rationale**: the tools workspace cannot import from the site and the site should not import from
  the tools (`no-tools-to-site` in `.dependency-cruiser.cjs`); shared is the package both already
  depend on (`@endzone/shared` is a dependency of both, and in the site's `transpilePackages`).
  Existing shared utils are flat (`utils/playoffWeeks.ts`), which also avoids the untested pattern of
  a nested subpath in the `exports` map.
- **Alternatives considered**:
  - A JSON block in an HTML comment inside the body: robust to parse, invisible on GitHub, so the
    owner could not see or fix what players will read. Rejected; the visible `## For players` list is
    both the record and the source.
  - A second Release asset (`notes.json`): needs a second authenticated call per release from the
    site. Rejected.
  - Writer and reader duplicated with a comment to keep them aligned: drifts silently. Rejected.
- **Reader rules** (so a hand-edited Release cannot break the page): a Release is used only when
  its tag matches `v\d+\.\d+\.\d+`, it is not a draft, and its body has both the `## For players`
  list and the `- Deployed: <ISO UTC>` line; any other Release is skipped, never an error. The date is
  read from the body, not from GitHub's `published_at`, because a retry creates the Release later
  than the deploy.

## R5. How the player-facing items are found

- **Decision**: for each change (first-parent commit between the previous tag and the published
  commit), list the files the commit **adds**: `git diff-tree --no-commit-id --name-only -r
--diff-filter=A <sha>`. Keep the paths that match `^specs/[^/]+/spec\.md$`. For each, read it as
  of that commit (`git show <sha>:<path>`), take its first line, and:
  - the line must be `# Feature Specification: <title>` with a non-empty title, else the spec is
    unusable and the change counts toward "Fixes and improvements";
  - an opt-out is a line `**Player notes**: none` (case-insensitive on `none`) found before the
    first `## ` heading and not inside an HTML comment, else the spec is hidden the same way.
    Every spec without the line is shown, so the 83 existing specs need no edit.
    A change adds an item per usable spec; a spec added by two changes of one release counts once
    (keyed by path). A change that yields no item makes the single "Fixes and improvements" line
    (last in the list). Items are in commit order, oldest first.
- **Rationale**: FR-016 says find the spec from the commit's files, not from the `RED-n` key, because
  some titles have none (`feat(field): ... (#108)` adds `specs/108-.../spec.md`), and only an added
  spec counts (a fix that edits an old spec adds none). Reading the file at the squash commit, not at
  the published commit, means a later edit to a title cannot change an old release.
- **Alternatives considered**:
  - Parse the `RED-n` key and glob `specs/0n*`: misses titles without a key. Rejected by FR-016.
  - Read the pull request's title: Portuguese, not player-facing. Rejected.
  - Check the whole `**Player notes**` line anywhere in the file: a template comment containing the
    example would opt out every new spec. The regex requires the line to start with `**` and the
    template's guidance is written inside a single-line HTML comment; a test covers it.

## R6. The version rule

- **Decision**: per change, from the squash subject (the pull request title with the number
  appended) and the commit body:
  - major: a `!` before the colon (`^[\w-]+(\([^)]*\))?!:`) or `BREAKING CHANGE` in the message;
  - minor: `^feat` followed by `(`, `:` or `!` (so `feat(field):` and `feat:`, not `feature` or a word
    that merely starts with `feat`), or `^RED-\d+:`;
  - patch: anything else (`fix`, `chore`, `test`, `docs`, `refactor`, `perf`, no type).
    The largest change decides; a minor resets the patch and a major resets minor and patch. The pull
    request number is `(#123)` at the end, or `- #123` at the end, else absent; the title shown is the
    subject without that suffix. The baseline with no tag is `1.0.0`, so the first deploy is at least
    `1.0.1`.
- **Rationale**: matches the spec's Clarifications and FR-007 and the two real title shapes in the
  log (`RED-110: ...`, `feat(field): ...`, `fix(league): ...`, one `... - #106`). `feat` followed by a
  delimiter is the reading of "starts with `feat`" that cannot misfire on a title word.
- **Alternatives considered**: date-based versions (rejected by the owner in the Clarifications);
  semver from labels or files changed (not available on a squash commit); reading the body's
  `Co-authored` lines (noise).

## R7. Which commit gets a number, and a commit an older release covers

- **Decision**: the published commit is the `--commit` argument (the script's `SHA`). Cases, in
  order:
  1. a `v*` tag points at it: existing (R2);
  2. a `v*` tag points at a descendant of it (a later release already holds it): print
     `Commit abc1234 is already part of v1.5.0; nothing to record.`, exit 0, write nothing;
  3. the highest tag is not an ancestor of it (history diverged): not recorded, `exit 1`, with the
     two commits named; nothing is written;
  4. otherwise a new release: the changes are `<highest tag's commit>..<commit>` first-parent, or only
     the commit itself with a line that earlier history is not covered when no tag exists.
- **Rationale**: tags are taken at `origin/main`'s newest commit, so every deploy descends from the
  last tag. Case 2 is the only way the spec's "the finishing command works for any published commit,
  not only the newest" can be met without listing one change in two releases: a failed record of an
  older deploy is already inside the next release's list (its range starts at the last tag). Tagging
  the older commit later would number it after the newer one and repeat its changes.
- **Open for the owner**: this is a reading of that edge case, flagged in the plan's "Open points".
  The literal alternative (tag the older commit with the next number and list the changes since the
  nearest earlier ancestor tag) is a small change to `planRelease.ts` if the owner prefers it.

## R8. FR-020: how the site reads the last releases (the choice)

- **Decision**: a server-side read of the repository's Releases from GitHub's REST API, with a
  read-only fine-grained personal access token, cached in the server's memory.
  - `GET https://api.github.com/repos/<repo>/releases?per_page=30` with `Authorization: Bearer
<token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28` and a
    `User-Agent`, `cache: 'no-store'` and a 3-second `AbortSignal.timeout`.
  - `<repo>` is `GITHUB_RELEASES_REPO` or, by default, `endzone-manager/endzone-simulator` (the
    `origin` remote). The token is `GITHUB_RELEASES_TOKEN`, a server variable (no `NEXT_PUBLIC_`
    prefix) so the browser never gets it.
  - The answer is parsed by `parseReleaseBody` (R4), sorted by version, and kept for 5 minutes in a
    module-level variable, as `lib/gameAvailability.ts` keeps the game flag for 15 seconds
    (`CACHE_MS`, `READ_TIMEOUT_MS`, a `now` argument for tests, a `forget...` function). A read that
    fails, or a missing token, is kept for 60 seconds as "unreadable" so a GitHub outage is not
    retried on every view. Unreadable means no section and no Version line (FR-021).
  - No `'use cache'` or `cacheLife`: the repository uses none today (a search of `packages/website`
    finds neither); its one cached read is the in-memory one above. The page awaits `connection()`
    first so `Date.now()` is read in a dynamic render, the documented way under `cacheComponents`.
- **Cache time**: 5 minutes. SC-009 and US3 scenario 3 ("after the cache time, no new deploy") hold
  per server instance, so a new release shows within 5 minutes (a rarely used instance reads fresh
  on its first view).
- **Secret and owner step**: create a fine-grained token (resource owner `endzone-manager`, only
  this repository, permission **Contents: Read-only**, which is what listing Releases needs, plus the
  mandatory Metadata read, with an expiry), and add it as `GITHUB_RELEASES_TOKEN` to the Vercel
  project's **Production** environment (sensitive), before the deploy that ships this change: a
  variable added later reaches only deployments made after it. If the organization requires approval
  of fine-grained tokens, an organization owner approves it. When it expires the section and the
  Version line disappear without an error (FR-021) and a `[releases]` warning is logged; the plan
  asks for an expiry reminder in the owner's step list. Locally the variable is optional: without it
  the page is the page without the section. The step-by-step is in quickstart.md.
- **Rationale**: it is the only option that keeps GitHub Releases as the single source of the
  changelog (the owner's Clarification), needs no second place to keep in sync, adds no table, no
  workflow and no write credential to a developer machine (FR-027, constitution V), and makes a
  release visible without a site deploy (FR-020). The release step already fixed the items in the
  Release body (FR-010), so the site needs neither the repository's history nor its spec files.
- **Alternatives considered**:
  - **The release step writes the notes to Vercel Blob or Edge Config (Global Config)**: needs a
    new Vercel resource, a write token on the owner's machine (a second credential with a wider reach
    than a read-only one), and a second record that can differ from the Release; the site would still
    need a read credential for Blob. More moving parts for the same result. Rejected.
  - **A Supabase table written by the release step**: reaches the production database from a
    developer machine (constitution V) and FR-027 forbids a table. Rejected.
  - **A JSON file committed to `main` or baked into the build**: a commit per deploy (FR-001) or a
    notes list that only updates with a site deploy, which is the release the deploy has not made yet.
    Rejected.
  - **A GitHub App or a classic token**: an App is a larger setup for one read; a classic token is
    broader than needed (all repositories the owner can reach). Rejected; the fine-grained token is
    the narrowest credential GitHub offers for this.
  - **Next's data cache (`fetch` with `next: { revalidate }`, or `'use cache'`)**: would work, but
    the repository's convention is the in-memory TTL, and it keeps the cache logic testable with a
    `now` argument and no Next runtime. Rejected for consistency.
  - **Serving stale data when a read fails**: `isGameOpen` does that for a flag; for release notes
    the spec says unreadable means no section, and a stale list would hide a failing token. Rejected.
- **Risk**: the token expires or the organization revokes it, and nobody notices because the page
  degrades silently. Mitigation: a warning line in the server log on every failed read (once per 60
  seconds), and the expiry reminder.

## R9. The About page

- **Decision**: `app/play/about/page.tsx` becomes an async server component: `await connection()`,
  `const releases = await getLatestReleases()`, then `<AboutScreen releases={releases} />` inside the
  existing `Suspense`. `AboutScreen` (client) takes `releases: ReleaseSummary[]` (already newest
  first; empty when none or unreadable) and:
  - renders `WhatsNewSection` (id `whats-new`, from the exported `WHATS_NEW_ANCHOR`) with the first
    5 (`WHATS_NEW_LIMIT = 5`), each with its version, its date and its items, only when there is at
    least one;
  - renders the Version line from `releases[0].version` only when there is one, so the old `1.0.0` is
    never shown.
    `APP_VERSION` is removed from `packages/shared/src/constants/app.ts` (R12). The date is formatted
    from the release's UTC date with a fixed locale and `timeZone: 'UTC'` so server and browser render
    the same text. Layout, spacing, icons and the exact wording of the three states follow the four
    artboards named in the spec's Design source; the build reads them on the canvas.
- **Rationale**: the page is a server component and `AboutScreen` is a `'use client'` component, so
  the read belongs in the page and the data goes down as a prop, which also makes the screen's tests
  plain renders with fake releases (FR-025). The sorting and the limit are split on purpose: the
  reader sorts (a concern of the data), the screen cuts to 5 (a concern of the view), so "5 newest of 6"
  is testable on the screen with no GitHub.
- **Alternatives considered**: reading inside `AboutScreen` through an effect (a client call to
  GitHub would expose the token; a route handler adds a hop). Rejected. A `use cache` component
  (R8). Rejected.

## R10. The account menu item and its measurement

- **Decision**: `accountMenu.tsx` gets a `DropdownMenuItem asChild` with a `Link` to
  `gamePaths.aboutWhatsNew` (`/play/about#whats-new`) after Profile and before Sign Out, with
  `onClick={() => trackEvent('feature_used', { feature: 'header.whats_new_link' })}` and the icon the
  artboard shows. `featureCatalog.ts` gets `'header.whats_new_link': "The account menu's link to
What's new"`.
- **Dashboard check**: `lib/analytics/dashboards/engagementDashboard.ts` has one chart,
  `features_used`, that counts `feature_used` (daily active) broken down by the `feature` property;
  no dashboard lists the `header.*` entries one by one. The new entry is therefore on the chart with
  no change, and `catalogCoverage.test.ts` (events on a chart, descriptions not blank) stays green.
  There is no `offDashboard` field for features. No event is added (the spec's decision), so
  `eventCatalog.ts`, `eventProperties.ts` (`feature_used: { feature: FeatureName }` already
  derives from the catalog) and `/sync-dashboards` are untouched.
- **Rationale**: the item is a copy of `header.profile_link` in shape and test, so it adds one test
  case and no new pattern.

## R11. The release step's `runCommand` is its own file

- **Decision**: `release/adapters/runCommand.ts` and `commandFailure.ts` repeat
  `ship/adapters/runCommand.ts` and `commandFailure.ts` (about 35 lines).
- **Rationale**: PR #113 is not on `main`, so a path import would not compile on this branch, and
  moving the file would edit RED-120's code. Once both are on `main`, one follow-up can point both at
  one file; it is not part of this issue (no opportunistic refactor).
- **Alternatives considered**: waiting for #113 (blocks the whole issue on another review);
  importing `ship` from this branch by copying its files (the same duplication, with more of it).

## R12. Small readings of the spec

- `APP_VERSION` is deleted rather than left unused: it is read only by the About screen (a search of
  `packages` finds no other use), FR-019 says it must not feed the page, and a left-over `1.0.0`
  constant would invite the next reader to use it. The six `package.json` versions stay at `1.0.0`.
- The page's Version line shows `1.5.0` (no `v`), as the spec's scenario 6 says; the tag and the Release
  are `v1.5.0`. The release headings in the section show the same `1.5.0` form, subject to the
  artboard.
- A release with no feature item shows only "Fixes and improvements" (FR-017); `formatReleaseBody`
  always writes the line when a change yielded no item.
- The deploy address, when missing or not an `http(s)` address, is left out of the Release with the
  line `- Address: not available` (spec edge case), and the finishing command is printed with the
  address when the step had one.

## R13. `ship` once #113 lands, and the order of the two pull requests

- **Decision**: `ship` makes no release call; it reads the deploy script's result. After #113 is on
  `main`: `runDeployScript.ts` also parses the release step's last line (`Version: v1.5.0`), the
  `publishSite.ts` step maps a deploy that exited 3 after a `Published` line to a stop at a new step
  `release` (the site is live; the next step is the finishing command, not another deploy),
  `formatShipReport.ts` adds a `Version` row, and the fake world and tests follow. Details in the
  plan's "RED-120 and this plan".
- **Rationale**: FR-003 asks for exactly this and FR-016 and FR-022 of RED-120 keep the script's
  behaviour, which the hook (a call after the upload) respects. Before #113 lands, `yarn ship`
  would show a release failure as a deploy stop with the release's message in its tail; acceptable
  for the interim because the message names the finishing command.
- **Order**: both pull requests edit `package.json` scripts, README Deployment and CLAUDE.md
  (Workflow, Common Commands, tools description). Whoever merges second rebases and keeps both texts.
  `specs/120-ship-command/spec.md` needs the `**Player notes**: none` line in PR #113 (spec
  Assumptions), which is another ticket's folder and so an owner step here.

## Build notes

- **Outside facts (checked 2026-11-25)**: `gh release create --help` lists `--verify-tag`, `--title`
  and `--notes`; `gh release view <unknown tag> --json url,body` prints `release not found`; in a
  throwaway repository `for-each-ref` printed a peeled commit for an annotated tag and an empty third
  column for a lightweight one, and `%(taggerdate:unix)` printed seconds; `git diff-tree ...
--diff-filter=A` on the squash commit of `feat(field): ... (#108)` lists `specs/108-turnover-on-downs-word/spec.md`;
  `git ls-remote --tags origin 'refs/tags/v*'` prints nothing; `gh api "repos/endzone-manager/endzone-simulator/releases?per_page=30"` answers 200. No difference from the plan.
- **R9, the artboards**: the canvas could not be opened while building. The section follows the
  plan and the owner's note: a Card headed "What's new" in the page's `glass` style as the last card, after "Technical
  Details", each release a version (`1.5.0`, no `v`) and its date
  (`Nov 25, 2026`) on one line and its items as a bulleted list; the Version line reads `1.5.0`; the
  account menu item reads "What's new" with the Sparkles icon between Profile and Sign Out. Spacing,
  colours and the phone and light-theme variants are those of the page's existing cards and are to be
  compared with the artboards in the browser check (T086).
