# Feature Specification: Every Site Deploy Gets a Version, a Changelog Entry and a Tag

**Linear**: RED-121 (https://linear.app/redzonegame/issue/RED-121/ferramentas-versao-changelog-e-tag-a-cada-deploy-do-site)

**Feature Branch**: `lpansarini/red-121-ferramentas-versao-changelog-e-tag-a-cada`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "RED-121: Ferramentas: versão, changelog e tag a cada deploy do site. Each merge on main goes to redzoneboss.com with `yarn deploy:website` (and, after RED-120, `yarn ship`), but nothing records what was published. Every deploy should leave a new version, a changelog entry, a git tag on the published commit and a record of the deploy. The owner also wants the game to show what was done in the last versions."

**Player notes**: none

## Original Issue

**RED-121: Ferramentas: versão, changelog e tag a cada deploy do site**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · no comments.

> ## Contexto
>
> Cada merge no main vai para o redzoneboss.com com `yarn deploy:website` (e, depois da RED-120, com `yarn ship`), mas nada registra o que foi publicado: o `package.json` não tem uma versão que muda, não existe changelog e nenhum commit publicado ganha tag. Para saber o que está no ar ou o que mudou entre dois deploys, hoje só lendo o histórico do git.
>
> ## Escopo
>
> - Uma versão do produto no `package.json`, que sobe a cada deploy.
> - Um `CHANGELOG.md` com uma entrada por versão: data, o que mudou (vindo dos PRs/issues que entraram) e o commit publicado.
> - Uma tag git por deploy (por exemplo `v1.4.0`) no commit publicado, enviada ao GitHub.
> - Um registro organizado de cada deploy: versão, commit, data e endereço do deploy.
> - Encaixar no fluxo de publicação (`yarn ship` / `yarn deploy:website`) para que isso aconteça sozinho em todo deploy.
>
> ## Pronto quando
>
> - Um deploy gera a versão nova, a entrada no changelog e a tag no commit publicado, sem passo manual, com teste.

## Clarifications

### Session 2026-11-25

- Q: Where is the release written: outside the tree (tag + GitHub Release), in the pull request before the merge, or in a release commit on main after the deploy? → A: Outside the tree, as a tag and a GitHub Release only. No commit is written to main, the six `package.json` files stay at `1.0.0`, and no `CHANGELOG.md` is kept in the repository: the GitHub Releases are the changelog. This is the owner's decision and it replaces two scope lines of the issue (the version in `package.json` and the `CHANGELOG.md` file).
- Q: How is the version chosen: semver from the pull request titles, or date-based? → A: Semver by pull request type: a title that starts with `feat` or `RED-n:` is a minor change, a `!` before the colon or `BREAKING CHANGE` is a major one, anything else is a patch, and the largest change in the deploy wins. The highest tag is the counter and `1.0.0` is the baseline when there is no tag.
- Q: Does the site show the version? → A: Yes, and more than the issue asked. The owner said: "eu acho que pode colocar coisas que foi feito nas ultimas versões, talvez segurar os ultimos 5 releases". The game's About page gets a "What's new" section with the last 5 releases (version, date, what went in), and its Version line follows the latest release. The player-facing text comes from the English titles of the specs that shipped each change. The layouts are on the artboards named in the Design source, which the owner approved.
- Q: How does a player reach the About page, which nothing links to today? → A: A "What's new" item in the game's account menu, in the game's header next to Profile, linking to the "What's new" section of the About page. No notice on the Central.
- Q: How do tooling specs stay off the players' list? → A: A `**Player notes**: none` line in the spec's header, as proposed. The spec template override gains it, specs 120 and 121 carry it, and older specs are shown by default.

## Design source

Artboards on the Carreira page of the "Redzone Boss Admin" canvas
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), approved by the owner on 2026-11-25. The build
follows them:

- "About · novidades (RED-121)": the "What's new" section and the page's Version line.
- "About · novidades, celular, tema claro (RED-121)": the same on a phone, in the light theme.
- "About · sem a seção quando a leitura falha (RED-121)": the page when the releases cannot be read.
- "Menu da conta · What's new (RED-121)": the account menu's new item. It is being added to the
  canvas.

The release tooling itself (tags, Releases, the deploy hook) has no screen; its only output is text
in the owner's terminal and the GitHub Releases.

What the code does today:

- Every `package.json` (the root and the six workspaces `database`, `engine`, `league`, `shared`,
  `tools`, `website`) says `"version": "1.0.0"` and has never changed. The repository has no git tag
  and no `CHANGELOG.md`. `docs/` and the README's Deployment section say nothing about releases.
- The About page is `packages/website/app/play/about/page.tsx`, which renders
  `packages/website/game/screens/aboutScreen/aboutScreen.tsx`, a client component. It has two cards,
  "About the Game" and "Technical Details". Technical Details prints `Version: 1.0.0`, which comes
  from the hard-coded constant `APP_VERSION` in `packages/shared/src/constants/app.ts`. That constant
  is read only by this screen. Nothing links to the page today (`gamePaths.about` exists and no
  component uses it), so a player reaches it only by typing the address. The game header's account
  menu (`game/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx`)
  holds Profile and Sign Out; its clicks are counted as `feature_used` entries `header.*`. It sits under `/play`, so
  it needs a session, and it follows the game's release flag like every `/play` page.
- `scripts/deployWebsite.sh` (`yarn deploy:website [--dry-run]`) publishes `origin/main`'s newest
  commit. It checks `local-ci` and the `Supabase Preview` check, builds a clean copy with
  `git archive`, and uploads it with the pinned `vercel@60.1.3`. Its last line is
  `Published <short sha>: <deployment address>`. The clean copy has no git history, so the script
  already hands the build one fact, the commit, as `POSTHOG_RELEASE_VERSION=<sha>`
  (`packages/website/next.config.ts` uses it for source maps). The script knows nothing else about
  releases.
- The site is published by the owner's terminal. The CI job "Publish site" (`.github/workflows/ci.yml`)
  runs the same script with `contents: read` only, but GitHub Actions does not run for this
  repository today.
- Pull requests are squash-merged, so each deploy's changes are commits on main whose subject is the
  pull request's title with the number appended: `RED-110: Standings: ... (#109)`,
  `feat(field): ... (#108)`, `fix(league): ... (#111)`. Titles come in two shapes: `RED-n: <title>`
  with no type, and conventional `feat(scope):` / `fix(scope):` / `chore:` / `test:`. One recent
  subject ends in `- #106` instead of `(#106)`. The pull request's title is often Portuguese, so it
  is not player-facing text.
- A squash commit that ships a feature adds that feature's `specs/NNN-slug/spec.md` to the tree, also
  when the pull request's title carries no `RED-n` key (`feat(field): ... (#108)` adds
  `specs/108-.../spec.md`). Fix pull requests (`fix(league): ... (#111)`) add none. The first line of
  each of the 83 specs is `# Feature Specification: <title>`, and every title is English.
- The issue's tracker entry is deleted after the merge (`/finish-issue`); the record that stays is
  `specs/NNN-slug/`.
- RED-120 (spec `specs/120-ship-command/spec.md`, in progress) adds `yarn ship <PR>`: checks,
  `local-ci`, squash merge, Supabase wait, then `yarn deploy:website`, and prints the pull request,
  the merge commit, the published commit and the deploy address. It keeps `deployWebsite.sh`'s
  behaviour (its FR-016 and FR-022) and parses the script's `Published <sha>: <url>` line. Its code
  lives in `packages/tools/src/ship/` with injected outside calls and fakes; that is the pattern
  the release tooling follows. This issue hooks into the deploy script, not into `ship`, so a direct
  `yarn deploy:website` is recorded too.
- The game's data is in Supabase Postgres, and constitution V says the real project is never
  reached from a developer machine. The release step runs on the owner's machine, so it cannot
  write to the production database.
- The repository is private, so the site cannot read its GitHub Releases without a credential.
- Analytics: the game sends `$pageview` for every page (`PostHogPageView` in `app/play/layout.tsx`).
  Page-opening and link events are in `packages/website/lib/analytics/eventCatalog.ts` and
  `featureCatalog.ts`.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A deploy leaves a version, a tag and a list of what changed (Priority: P1)

The owner ships a pull request, with `yarn ship 123` or by merging and running
`yarn deploy:website`. When the site is up, the command also records the release: it picks the next
version, tags the published commit, sends the tag to GitHub, and writes the release record with the
date, the commit, the deploy address and the pull requests that went out. The command's last lines
show the version.

**Why this priority**: this is the whole issue. Today the only way to know what is live is to read
the git log.

**Independent Test**: run the release step against a fake git and a fake GitHub with a commit,
a deploy address and a list of commits since the last tag, and check the tag, the push, the release
record and the printed version.

**Acceptance Scenarios**:

1. **Given** `v1.4.0` is the latest tag and two pull requests were merged since the commit it
   points to, **When** a deploy of the newest main commit succeeds, **Then** a new tag is made on
   that commit, it is sent to GitHub, and the release record lists both pull requests, the date,
   the commit and the deploy address.
2. **Given** a deploy through `yarn ship 123`, **When** it ends, **Then** its report shows the
   version next to the published commit and the address.
3. **Given** a deploy through `yarn deploy:website` alone, **When** it ends, **Then** the same
   record is made and the version is printed after the `Published ...` line.
4. **Given** `yarn deploy:website --dry-run`, **When** it ends, **Then** no version is picked, no
   tag is made and nothing is sent to GitHub.

---

### User Story 2 - A deploy that did not happen leaves no release, and a release that did not finish can be finished (Priority: P1)

The deploy is refused (a guard, a missing Vercel link, a failed upload): no version is used and no
tag exists, so the next deploy takes the same number. The other failure is the opposite: the site is
up but the tag or the release record could not be written (no network, GitHub error). The command
says the site is published but not recorded, and the owner can finish the record without deploying
again.

**Why this priority**: a tag on a commit that never went live would lie about what is published, and
a live deploy with no record is the problem the issue exists to remove.

**Independent Test**: with the fake deploy refusing, check that no release call is made; with the
deploy succeeding and the fake GitHub failing, check the message, the exit code and that the retry
finishes the record with the same version.

**Acceptance Scenarios**:

1. **Given** `deployWebsite.sh` refuses or the upload fails, **When** the command ends, **Then** no
   tag, push or release record was made and the output is the deploy's own.
2. **Given** the upload succeeded and sending the tag failed, **When** the command ends, **Then** it
   says the site is published and the release is not recorded, names the version it was about to
   use, gives the command that finishes it, and exits non-zero.
3. **Given** the tag was sent but the release record failed, **When** the owner runs the finishing
   command, **Then** it makes the missing record under the same version and makes no second tag.
4. **Given** a tag with the same name already exists on GitHub pointing at another commit, **When**
   the release step runs, **Then** it stops without moving or deleting the tag and says so.

---

### User Story 3 - Players read what is new on the About page (Priority: P2)

A player opens the game's About page and finds a "What's new" section with the last 5 releases,
newest first. Each shows its version, its date and what went in, in plain English: the names of the
features that shipped, such as "The league leaders open the player's page". Changes that are not a
named feature, such as bug fixes, appear as one line, "Fixes and improvements". The page's Version
line shows the latest release.

**Why this priority**: it is the owner's addition. It makes the release record useful to the people
who play, but the record (stories 1 and 2) works without it.

**Independent Test**: render the About screen with 6 fake releases and check that only the newest 5
show, in order, with their items; render it with the reading failing and check that the page is the
same as today without the section.

**Acceptance Scenarios**:

1. **Given** 7 releases exist, **When** a signed-in player opens `/play/about`, **Then** the
   section lists the 5 newest, newest first, each with its version, date and items, and nothing
   older.
2. **Given** a release shipped two features and a bug fix, **When** the player reads it, **Then**
   it lists the two feature titles and one "Fixes and improvements" line, and shows no pull request
   number, commit, `RED-n` key or Portuguese title.
3. **Given** a deploy just recorded a new release, **When** the player opens the page after the
   cache time, **Then** the new release is on top, with no new deploy of the site.
4. **Given** the releases cannot be read (GitHub or the store is down, the credential is missing or
   expired), **When** the player opens the page, **Then** the page shows as it does today, with no
   "What's new" section, no Version line and no error message.
5. **Given** fewer than 5 releases exist, **When** the player opens the page, **Then** it lists
   those; with none, the section is not on the page.
6. **Given** the latest release is `v1.5.0`, **When** the player opens the page, **Then** its Version
   line says `1.5.0`, not the old `1.0.0`.

---

### User Story 4 - Deploying the same commit again keeps its version (Priority: P2)

A deploy that publishes a commit that already has a release (the owner reruns the deploy after a
Vercel hiccup, or main did not move) does not make a new version.

**Why this priority**: the deploy script can run any number of times on the same commit; a version
per run would make the numbers meaningless.

**Independent Test**: with a fake git where the published commit already carries a release tag, run
the release step and check that no tag, push or release record is made and the existing version is
printed.

**Acceptance Scenarios**:

1. **Given** the published commit already carries tag `v1.4.1`, **When** the deploy succeeds again,
   **Then** no new version is made, and the output says it is already released as `v1.4.1`.
2. **Given** the owner rolled production back in Vercel, **When** nothing else is done, **Then** the
   release record does not change: it says what was published, not what is live now (documented, see
   FR-013).

---

### User Story 5 - The owner reads what changed between two deploys (Priority: P2)

The owner opens the list of releases on GitHub and sees, for each version, the date, the published
commit, the deploy address and only the pull requests that went out in that deploy. Two versions
can be compared by their tags.

**Why this priority**: the reason for the issue is answering "what is live" and "what changed since
the last deploy" without reading the log.

**Independent Test**: build the notes for two consecutive fake releases and check that the second
holds only the commits after the first's tag.

**Acceptance Scenarios**:

1. **Given** releases `v1.4.0` and `v1.4.1`, **When** the owner opens `v1.4.1`, **Then** its list
   holds exactly the pull requests merged after `v1.4.0`'s commit and up to `v1.4.1`'s.
2. **Given** a main commit that did not come from a pull request (no number in its subject),
   **When** the list is built, **Then** it appears with its short commit instead of a pull request
   number, with its subject as written.

---

### User Story 6 - The first release starts from today's number (Priority: P3)

There is no tag today and every `package.json` says `1.0.0`. The first deploy after this ships takes
`1.0.0` as the starting point and records only its own changes, not the whole history.

**Why this priority**: it happens once, but without a rule the first entry would list 600 commits
or fail.

**Independent Test**: run the release step with no tags in the fake git and check the version and
the list.

**Acceptance Scenarios**:

1. **Given** no `v*` tag exists, **When** the first deploy succeeds, **Then** the version is the
   next one after `1.0.0` by the versioning rule, and the list holds the published commit's own
   pull request only, with a line saying earlier history is not covered.

---

### Edge Cases

- Two merges back to back, published by one deploy: the list holds both and the version rises by
  the larger of the two changes. The player's release lists the items of both.
- Another machine already created the next tag: the latest version is read from GitHub's tags, not
  only the local ones, so two machines do not make the same version. A tag that is rejected as
  already existing is an error (User Story 2 scenario 4), never a force.
- The published commit is not the newest main commit by the time the tag is made: the tag goes on
  the commit the deploy uploaded (the script's `SHA`), never on whatever `origin/main` is later.
- The deploy address is missing from the script's output: the release is still recorded, with the
  address left out and a line saying so. It is not a reason to skip the tag.
- A main commit whose subject has no type and no number: it counts as a patch change and appears by
  its subject and short commit on GitHub.
- `gh` is not signed in or has no right to write releases: the deploy has already gone out, so this
  is the "published but not recorded" case of User Story 2.
- The deploy runs in GitHub Actions (the "Publish site" job): the job has `contents: read` and
  Actions does not run today, so the release step is not part of that path (assumption).
- A hotfix is deployed while an older release's record failed: the finishing command works for any
  published commit, not only the newest.
- A pull request that only edits an old spec (a fix that amends `specs/108-.../spec.md`) is not a
  new feature: only a spec the change adds counts as an item.
- A pull request adds two specs: two items.
- A spec whose first line is not `# Feature Specification: <title>`, or whose title is empty: the
  change counts as one without a spec, so it joins the "Fixes and improvements" line.
- The newest release is recorded after the site was built, so the site cannot learn it at build
  time: it reads the releases while running, and a player may see the previous release until the
  cache time passes.
- A Vercel rollback: the page still shows the latest release as the version, since the record states
  what was published, not what is live.

## Requirements _(mandatory)_

### Functional Requirements

**Where the record lives**

- **FR-001**: The release's version, changelog entry, commit, date and deploy address MUST be
  recorded without writing a commit to `main`: as an annotated git tag on the published commit and
  a GitHub Release for that tag. The six `package.json` versions MUST stay at `1.0.0` and no
  `CHANGELOG.md` is added: the GitHub Releases are the changelog. This replaces two scope lines of
  the issue, the version in `package.json` and the `CHANGELOG.md` file, by the owner's decision
  (see Clarifications).

**The release step**

- **FR-002**: `scripts/deployWebsite.sh` MUST call the release step after the upload succeeds and
  never before. It MUST NOT call it on `--dry-run`, on a refusal, or when the upload fails. Every
  existing refusal and check of the script stays as it is; the call is the only change to it.
- **FR-003**: Because `yarn ship` runs `yarn deploy:website`, the release step MUST run for
  `yarn ship` without a second call. `yarn ship`'s report (RED-120) MUST show the version and tag
  next to the published commit and the address, and a release failure MUST make `yarn ship` exit
  non-zero with the step named "release". If RED-120 has not merged when this is built, the report
  change waits for it and the deploy hook still ships alone.
- **FR-004**: The release step MUST take the commit and the deploy address from the deploy
  (`SHA` and the address on the `Published <short sha>: <address>` line), not from `origin/main`
  read again later.
- **FR-005**: The release step MUST be written as a tested program with injected outside calls
  (git, GitHub through `gh`, the clock), in the `packages/tools` workspace next to the RED-120
  code, and not as more shell in `deployWebsite.sh`. Its files follow `docs/STYLE_GUIDE.md`.

**Version**

- **FR-006**: The latest version MUST be read from the `v<major>.<minor>.<patch>` tags on GitHub
  (after fetching them), ignoring any other tag. With none, the starting point is `1.0.0`, the
  number the root `package.json` carries today. Tags are the counter; no file is the source of the
  number.
- **FR-007**: The next version MUST be decided by the changes that went out since the latest tag.
  A change whose pull request title starts with `feat` or with `RED-n:` is minor. A `!` before the
  colon, or `BREAKING CHANGE` in the commit, is major. Anything else (`fix`, `chore`, `test`,
  `docs`, `refactor`, `perf`, a subject with no type) is a patch. The largest change in the deploy
  decides, and a minor resets the patch number, a major resets both.
- **FR-008**: The tag MUST be annotated, named `v<version>`, placed on the published commit, and
  sent to `origin`. The command MUST NOT move, delete or force-push a tag. A tag that exists with
  another commit is an error.
- **FR-009**: When the published commit already carries a `v*` tag, the step MUST NOT make a new
  version, tag or release record. It prints the existing version.

**The record**

- **FR-010**: The GitHub Release for the tag MUST hold: the version, the date of the deploy (UTC),
  the published commit (full SHA, with the link to it), the deploy address, and the changes list.
  It MUST also link the comparison with the previous tag when one exists. It MUST also hold or
  point to the player-facing items of FR-016 and FR-017, fixed when the release is recorded.
- **FR-011**: The changes list MUST be the first-parent commits on main after the previous tag's
  commit, up to and including the published commit, one line each: the pull request number (read
  from the squash subject, `(#123)` or `#123`) and its title. A commit with no number shows its
  short SHA. With no previous tag, the list holds the published commit's own change and a line that
  earlier history is not covered.
- **FR-012**: The Release MUST be created only after the tag was sent, and a retry MUST complete a
  missing Release under the same tag (User Story 2).

**Failure and rerun**

- **FR-013**: When the upload succeeded but the tag, the push or the Release failed, the command
  MUST print that the site is published and not recorded, name the version, and give the command that
  finishes the record for that commit, and MUST exit non-zero. That finishing command MUST be safe
  to run again: it never makes a second tag for a commit that has one. The documentation MUST say
  that the record states what was published, not what is live: a Vercel rollback is not recorded.
- **FR-014**: A deploy that did not upload MUST leave no tag, no push and no Release.

**What players see**

- **FR-015**: The game's About page MUST have a "What's new" section with the last 5 releases,
  newest first. Each shows its version, its date and its items, and the newest carries a red
  "Latest" chip (as the game's red "You" chips). Fewer than 5 releases show those;
  none shows no section. The layout follows the artboards "About · novidades (RED-121)" (and its phone and light-theme variant), and the page without the section follows "About · sem a seção quando a leitura falha (RED-121)".
- **FR-016**: The items of a release MUST be the titles of the specs that shipped in it. A change's
  spec is the `specs/NNN-slug/spec.md` that its squash commit **adds**, found from the commit's
  files and not from the `RED-n` key in the title, since some titles have none. The item's text is
  the first line of that file with `# Feature Specification: ` removed, in English. It MUST NOT show
  a pull request number, a commit, a `RED-n` key or a pull request title. A spec added twice in one
  release is one item; a commit that only edits an old spec adds no item.
- **FR-017**: Changes that add no usable spec (bug fixes, chores, tests, a spec with no title, a
  spec that opts out by FR-018) MUST be shown as one line per release, "Fixes and improvements", no
  matter how many they are. A release with no feature item shows only that line. The wording is
  this spec's proposal, confirmed on the artboard.
- **FR-018**: A spec for tooling or other work no player sees MUST be able to keep its title out of
  the list, with a line in its header: `**Player notes**: none`. A change with such a spec counts
  toward the "Fixes and improvements" line, not as an item. A spec without the line is shown, so
  every spec written before RED-121 is shown. This spec carries the line.

- **FR-019**: The About page's Version line MUST show the latest release's version. The constant
  `APP_VERSION` in `packages/shared/src/constants/app.ts` (read only by this screen) MUST NOT feed
  the page any more. When the releases cannot be read, the line MUST NOT be shown; it never prints
  the old `1.0.0`.
- **FR-020**: The site MUST read the last 5 releases while running, or from a cache, and a new
  release MUST appear without a new deploy of the site, within the cache time the plan sets. A
  page view MUST NOT call GitHub each time. Writing the items MUST NOT reach the production
  database from a developer machine (constitution V), so the release step does not write to
  Supabase. The repository is private, so a site that reads GitHub Releases needs a server-side,
  read-only credential kept in the site's server environment and never sent to the browser. The
  alternative is that the release step writes the player-facing notes to a place the site reads,
  such as a file store. Which of the two is the plan's choice. Items are fixed at release time
  (FR-010) so the site does not need the repository's history or its spec files.
- **FR-021**: When the releases cannot be read or none exist, the About page MUST render as it did
  before this change, minus the section and the Version line, with no error message and no empty
  heading shown to the player. The failure MAY go to the server's error tracking.
- **FR-022**: The game header's account menu MUST get a "What's new" item, next to Profile, that
  opens the About page at its "What's new" section (`gamePaths.about` with the section's anchor). The
  Central shows no notice of a new release. The item follows the artboard "Menu da conta · What's
  new (RED-121)". Clicking it is counted (see Measurement).

**Tests and docs**

- **FR-023**: The release step MUST have a test with fake outside calls (no network, no real tag, no
  real `gh`) covering: the tag, push and Release after a successful deploy with the right version and
  changes list; no calls when the deploy did not succeed or on `--dry-run`; the first release with
  no tag; a published commit that already has a tag; the version rising by the largest change;
  a tag collision; a failure after the upload (message, exit code, and a retry that finishes the
  Release without a second tag). The building of the player-facing items has its own tests: an added
  spec becomes an item with its English title; an edited old spec does not; a fix becomes the
  "Fixes and improvements" line; a spec with `**Player notes**: none` is left out; a spec with no
  title falls back to the line; a title with no `RED-n` key still finds its spec.
- **FR-024**: Each of those tests MUST fail when the behaviour it covers is removed (for example,
  with the "already tagged" check taken out, the same-commit test must fail). The hook in
  `deployWebsite.sh` MUST have a test too: a deploy that succeeds calls the release step once, and
  one that is refused or run with `--dry-run` never calls it.
- **FR-025**: The About screen MUST have tests, in the game's test project, for: the 5 newest of 6
  releases, in order, with their items; the "Fixes and improvements" line; no section and no
  Version line when the reading fails; fewer than 5 and none; the Version line of the latest
  release. The reading is replaced by a fake, so no test calls GitHub. The account menu's test covers the
  new item: its link and its `feature_used` event.
- **FR-026**: The README's Deployment section and `CLAUDE.md`'s Workflow section MUST say where
  releases are read, how the version is chosen, the command that finishes a record, and the
  `**Player notes**: none` line. `.specify/templates/overrides/spec-template.md` MUST carry that line
  as an optional header. RED-120's `yarn ship` wording stays the owner's way to merge and publish.
- **FR-027**: The change MUST NOT add a commit to `main`, a workflow or a database table. It adds
  only the read-only server credential of FR-020 when the plan reads GitHub, the `gh` sign-in the
  deploy already assumes otherwise.

### Key Entities

- **Release**: one published deploy: version, tag, published commit, date, deploy address, the list
  of changes, and the player-facing items.
- **Version tag**: the annotated git tag `v<major>.<minor>.<patch>` on the published commit; the
  counter for the next version.
- **Change**: a first-parent main commit between two releases; carries a pull request number (when
  its subject has one), a title, a type that decides the bump, and the spec it adds, if any.
- **Item**: what a player reads for a release: a spec's English title, or the one line "Fixes and
  improvements".
- **Deploy result**: the commit and the address the deploy script reports.

## Measurement _(mandatory)_

- **Events**: no new event, by decision. Players see the section, but a "section viewed" event would
  only repeat the page's own view, and the game is in a closed beta with few players, so the owner
  reads the page's existing `$pageview` (path `/play/about`) in PostHog. The release tooling itself
  is a maintainer tool outside the game and the site, so it has nothing to count (constitution VI: a
  feature that needs no measurement says why).
- **Features**: one new entry in `featureCatalog.ts`, `header.whats_new_link` ("The account menu's
  link to What's new"), sent as `feature_used` when the item is clicked, next to
  `header.profile_link` in `accountMenu.tsx`.
- **Dashboards**: the entry goes on the chart that already counts `feature_used` by feature, if one
  of the dashboards in `lib/analytics/dashboards/` lists the other `header.*` entries; the plan
  checks, and `catalogCoverage.test.ts` must stay green.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: After a deploy, with no other command, GitHub holds a tag and a Release for the
  published commit, and the command's output names the version.
- **SC-002**: The owner can say which pull requests went out between two deploys by reading the
  later Release, with no use of `git log`.
- **SC-003**: In the tests, no scenario of a refused deploy, a failed upload or a dry run makes a
  tag, a push or a Release.
- **SC-004**: In the tests, deploying the same commit twice yields one tag and one version.
- **SC-005**: A published deploy whose record failed is finished by one command, with the same
  version and without deploying again.
- **SC-006**: After the change, `scripts/deployWebsite.sh` differs by the release call only, and
  `main` receives no commit from a deploy.
- **SC-007**: The first real deploy after the merge creates the first tag, and the Release's commit
  matches the commit the script printed.
- **SC-008**: A signed-in player opens `/play/about` and reads the last 5 releases with plain
  English items, and sees no pull request number, commit or Portuguese title.
- **SC-009**: A new release shows on the page within the cache time, with no deploy of the site.
- **SC-010**: With the releases unreadable, the About page is the page of today without the section
  and the Version line, and shows no error.
- **SC-011**: A signed-in player opens the account menu, finds "What's new" next to Profile, and
  lands on the section of the About page.

## Assumptions

- The owner runs the deploy from a machine with `gh` signed in and rights to push tags and create
  Releases, as `deploy:website` and `ci:local` already assume for statuses and checks.
- Releases are recorded outside CI. The "Publish site" job has `contents: read` and Actions does not
  run for the repository. If Actions comes back, that job needs `contents: write` and its own issue.
- `deploy:website` always publishes `origin/main`'s newest commit, so versions follow main's order
  and only rise.
- The six workspaces' `package.json` versions are internal (the packages are private) and stay at
  `1.0.0`.
- The first release counts from `1.0.0` and covers only its own changes. Earlier history is not
  backfilled with tags, so the first players' view holds one release.
- Squash-merge subjects keep ending with the pull request number, as GitHub writes them today; a
  subject without it is still listed (User Story 5 scenario 2).
- Every spec's first line is `# Feature Specification: <title>` with an English title, as all 83
  are today. The player-facing text is therefore English only; the game has no other language.
- The specs of RED-120 and RED-121 are tooling specs and carry `**Player notes**: none`. RED-120's
  spec reaches main with its own pull request, so if that pull request ships before it has the
  line, its title would show once; the owner adds the line in that pull request.
- The wording "Fixes and improvements" and the section's title "What's new" are on the artboards the
  owner approved. The stale "Built with" card of the About page is not part of this
  issue.
- `/finish-issue`, `yarn ship`'s own checks, and the deploy script's guards are untouched.
- The test runs in the `tools` workspace with `yarn test` (release step) and in the website's game
  project (About screen). How the shell hook is tested is the plan's choice; the requirement is
  FR-024.
