# Quickstart: Versions, Tags, Releases and "What's new"

Run from `.worktrees/red-121` after `yarn install` (a new worktree has none). The release tooling
has no screen: its results are tags and Releases on GitHub and text in the terminal. The About page
and the account menu are checked in the Orca browser against the artboards.

Never start the site's dev server (`CLAUDE.md`): it is already running. Find its port with
`lsof -iTCP -sTCP:LISTEN` if it is not 3000, and the folder it serves with
`lsof -a -p <pid> -d cwd` (it must be this worktree for the checks in section 4).

## 1. The owner's one-time step (before the deploy that ships this)

The About page reads the Releases of a private repository, so the site needs a read-only token.
Without it the page works and simply has no "What's new" section (FR-021).

1. GitHub, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new
   token:
   - Resource owner: `endzone-manager`.
   - Repository access: only `endzone-manager/endzone-simulator`.
   - Permissions: Repository, **Contents: Read-only** (Metadata read-only is added by GitHub).
   - Expiration: the longest the organization allows; put the date in the calendar. When it
     expires the section disappears on its own and the server log shows `[releases]` warnings.
   - If the organization asks for approval of fine-grained tokens, an organization owner approves
     the request in the organization's Settings, Personal access tokens, Pending requests.
2. Vercel, the site's project, Settings, Environment Variables: add `GITHUB_RELEASES_TOKEN` with
   the token, for **Production**, as sensitive. (Terminal alternative, from `packages/website`:
   `yarn dlx vercel@60.1.3 env add GITHUB_RELEASES_TOKEN production`.) Do this **before** the
   deploy that ships this change: a variable added later reaches only deployments made after it.
3. Nothing else: no workflow, no secret in GitHub, no table. `GITHUB_RELEASES_REPO` is optional and
   defaults to this repository.
4. In PR #113, add `**Player notes**: none` under `**Status**` in
   `specs/120-ship-command/spec.md`, so the `yarn ship` spec's title never shows to players (spec
   Assumptions). This ticket does not touch another ticket's folder.

## 2. Automated

```bash
# The release step (rules, flow over fakes, adapters' argv, and the deploy hook over fake binaries)
yarn workspace @endzone/tools run test src/release

# The shared format and version helpers
yarn workspace @endzone/shared run test

# The site: the GitHub read and its cache (server project), the About screen, page and menu (game project)
yarn workspace @endzone/website run test game/server/data/releases
yarn workspace @endzone/website run test game/screens/aboutScreen app/play/about game/components/gameShell game/navigation lib/analytics

# Before the commit (constitution II and the quality gates)
yarn test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

`yarn test` covers every touched workspace (tools, shared, website). No test calls GitHub or Vercel,
and none waits for real time.

`scripts/deployWebsite.sh` must differ from `main` by the hook only (SC-006). This must show three
added lines and nothing removed:

```bash
git diff origin/main -- scripts/deployWebsite.sh
```

### Revert check (FR-024, constitution II)

Each row: remove or break the behaviour in the source, run the command in the last column, see the
named test fail, restore, see it pass. Record the failing test names in the pull request.

| Behaviour removed                                                                | Test that must fail (file: case)                                                                                                     | Run                                                                                |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| the hook is removed from `deployWebsite.sh`                                      | `deployHook`: a successful deploy calls `yarn release` once with the commit and address                                              | `yarn workspace @endzone/tools run test src/release/deployHook`                    |
| the hook moves before the upload, or ignores `--dry-run`                         | `deployHook`: a dry run, a refused guard and a failed upload never call `yarn release`                                               | same                                                                               |
| the hook's `\|\| exit 3` is dropped                                              | `deployHook`: a failing release exits 3                                                                                              | same                                                                               |
| the hook runs under `GITHUB_ACTIONS=true`                                        | `deployHook`: CI never calls `yarn release`                                                                                          | same                                                                               |
| `planRelease` stops checking for a tag on the commit                             | `recordReleaseAgain`: the same commit makes no tag, push or Release and prints the existing version                                  | `yarn workspace @endzone/tools run test src/release`                               |
| a commit under a later tag is tagged again                                       | `recordReleaseAgain`: a commit covered by a later release writes nothing                                                             | same                                                                               |
| the largest change stops deciding (first or last wins)                           | `nextVersion` and `recordReleaseNew`: a patch then a minor gives a minor; a major beats a minor; minor resets the patch              | same                                                                               |
| `feat`/`RED-n:`/`!`/`BREAKING CHANGE` classification is loosened                 | `parseCommitSubject`: each title shape and `feature:` staying a patch                                                                | same                                                                               |
| the tag is created lightweight, or on `origin/main` instead of `--commit`        | `publishRecord` and `recordReleaseNew`: annotated tag on the given commit                                                            | same                                                                               |
| the Release is created before the tag is pushed                                  | `recordReleaseFailures`: a failed push makes no Release call                                                                         | same                                                                               |
| a tag that exists on another commit is moved or ignored                          | `recordReleaseFailures`: collision stops with nothing changed and no delete or force call                                            | same                                                                               |
| a failed push or Release exits 0, or hides the version and the finishing command | `formatReleaseOutcome` and `recordReleaseFailures`: message, version, `Finish` command, exit 1                                       | same                                                                               |
| the retry makes a second tag                                                     | `recordReleaseFailures`: a retry with the tag present creates only the missing Release                                               | same                                                                               |
| no tag: the whole history is listed, or the baseline is not `1.0.0`              | `recordReleaseFirst`: the version after `1.0.0`, one change, the earlier-history line                                                | same                                                                               |
| changes list ranges from the wrong tag                                           | `recordReleaseChanges`: the second release holds only the commits after the first's tag; a commit with no number shows its short SHA | same                                                                               |
| an edited old spec becomes an item                                               | `readPlayerItems`: an edited spec adds none                                                                                          | same                                                                               |
| the spec is found by the `RED-n` key instead of the commit's added files         | `readPlayerItems`: a title with no key still finds its spec                                                                          | same                                                                               |
| `**Player notes**: none` ignored, or matched inside a comment                    | `parseSpecHeader`: the opt-out hides the spec; the template's commented example does not                                             | same                                                                               |
| fixes stop collapsing to one line, or a PR/commit/`RED-n`/Portuguese title leaks | `readPlayerItems` and `formatReleaseBody`: one "Fixes and improvements" line, nothing else                                           | same, and `yarn workspace @endzone/shared run test`                                |
| the writer and the reader of the body drift                                      | `parseReleaseBody`: the round trip of `formatReleaseBody`                                                                            | `yarn workspace @endzone/shared run test`                                          |
| `getLatestReleases` stops caching, or caches a failure for 5 minutes             | `getLatestReleases`: two views, one request; a failed read is retried after 60 s and not before                                      | `yarn workspace @endzone/website run test game/server/data/releases`               |
| a failed read shows an error or `1.0.0`                                          | `aboutScreen` and `page`: no section, no Version line, no error text                                                                 | `yarn workspace @endzone/website run test game/screens/aboutScreen app/play/about` |
| the screen shows 6, or the oldest, or out of order                               | `aboutScreen`: the 5 newest of 6, in order, with their items                                                                         | same                                                                               |
| the Version line still reads `APP_VERSION`                                       | `aboutScreen`: the latest release's version                                                                                          | same                                                                               |
| the menu item loses its link or its event                                        | `accountMenu`: href `/play/about#whats-new` and `feature_used` `header.whats_new_link`                                               | `yarn workspace @endzone/website run test game/components/gameShell`               |

## 3. The release step against a scratch repository (before the merge)

No real tag is made in this repository. The step works on whatever repository the current folder
belongs to, so it is run from a throwaway clone with real `git` and `gh`. Replace `<owner>` with the
GitHub account that will hold the scratch repository.

```bash
gh repo create <owner>/redzone-releases-sandbox --private --clone
cd redzone-releases-sandbox
git commit --allow-empty -m "chore: start"
git push -u origin HEAD
```

Make three squash-style commits on the default branch: a fix, a spec that opts out, and a feature
that adds a spec:

```bash
git commit --allow-empty -m "fix(league): a kicker fix (#1)"
mkdir -p specs/900-sample-tooling
printf '# Feature Specification: A tooling spec players never see\n\n**Player notes**: none\n' > specs/900-sample-tooling/spec.md
git add specs && git commit -m "RED-900: Exemplo em português (#2)"
mkdir -p specs/901-leaders
printf '# Feature Specification: The league leaders open the player page\n' > specs/901-leaders/spec.md
git add specs && git commit -m "feat(leaders): leaders link to the player (#3)"
git push
```

Run the step on the last commit, from the scratch clone, with the worktree's code:

```bash
npx --no-install tsx /Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-121/packages/tools/src/release/release.ts --commit HEAD --url https://example.vercel.app
```

Expect:

- `Release: no tag yet, starting from 1.0.0 (minor, 1 change)` (the first release lists only its own
  commit and says earlier history is not covered), then `Released v1.1.0: <address>` and
  `Version: v1.1.0`. The exit code is 0.
- On GitHub, the Release `v1.1.0` with the `Deploy`, `Changes` and `For players` sections of
  `contracts/releaseBody.md`, the full commit SHA linked, the address, and the single player item
  `The league leaders open the player page`.
- Run the same command again: `Already released as v1.1.0`, no new tag, no second Release.
- Add a fix commit (`git commit --allow-empty -m "fix: another fix (#4)"`, `git push`) and run it on
  `HEAD`: `v1.1.1`, a `Compare` link to `v1.1.0`, only the new commit under `Changes`, and
  `Fixes and improvements` as the only player item.
- Add a commit that adds `specs/902-other/spec.md` with the opt-out line, run it: `v1.1.2`, the
  spec's title is nowhere under `For players` (only `Fixes and improvements`). Add one that adds a
  spec with no `Player notes` line and a `feat` title: `v1.2.0` and its title is the item.
- Finish a failed record: sign `gh` out (`gh auth logout`), add a fix commit, push, and run the
  command: `The site is published, but the release is not recorded.` with `Step sign-in`, the
  `Finish` line and exit 1, and no tag made. Sign in again (`gh auth login`) and run the `Finish`
  line: the tag, the push and the Release are made. For a record that has its tag but no Release, add one more commit, tag it by
  hand (`git tag -a v1.3.0 HEAD -m x && git push origin v1.3.0`) and run the command: it reports
  `Completed the record of v1.3.0` and makes only the Release.

Keep the scratch repository for section 4 and delete it afterwards
(`gh repo delete <owner>/redzone-releases-sandbox --yes`).

## 4. The About page and the menu in the Orca browser

Sign in with the local account (`yarn db:reset` made it, and the game flag must be on:
`psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"`).

Seed seven releases in the scratch repository, so the page has more than five. Each command is one
Release in the documented format (replace `<owner>`; the dates only need to differ):

```bash
gh release create v2.0.1 --repo <owner>/redzone-releases-sandbox --title v2.0.1 --notes $'## Deploy\n\n- Deployed: 2026-11-01T10:00:00Z\n\n## For players\n\n- Fixes and improvements'
gh release create v2.1.0 --repo <owner>/redzone-releases-sandbox --title v2.1.0 --notes $'## Deploy\n\n- Deployed: 2026-11-05T10:00:00Z\n\n## For players\n\n- The league leaders open the player page\n- Fixes and improvements'
gh release create v2.2.0 --repo <owner>/redzone-releases-sandbox --title v2.2.0 --notes $'## Deploy\n\n- Deployed: 2026-11-10T10:00:00Z\n\n## For players\n\n- A stopped 4th down says TURNOVER ON DOWNS across the field'
gh release create v2.3.0 --repo <owner>/redzone-releases-sandbox --title v2.3.0 --notes $'## Deploy\n\n- Deployed: 2026-11-15T10:00:00Z\n\n## For players\n\n- Standings: league leaders open the player page\n- Fixes and improvements'
gh release create v2.3.1 --repo <owner>/redzone-releases-sandbox --title v2.3.1 --notes $'## Deploy\n\n- Deployed: 2026-11-18T10:00:00Z\n\n## For players\n\n- Fixes and improvements'
gh release create v2.4.0 --repo <owner>/redzone-releases-sandbox --title v2.4.0 --notes $'## Deploy\n\n- Deployed: 2026-11-22T10:00:00Z\n\n## For players\n\n- Real rosters\n- Player photos'
gh release create v2.5.0 --repo <owner>/redzone-releases-sandbox --title v2.5.0 --notes $'## Deploy\n\n- Deployed: 2026-11-25T10:00:00Z\n\n## For players\n\n- Versions and what is new\n- Fixes and improvements'
```

In `.env.development.local` (git-ignored, never committed) set `GITHUB_RELEASES_REPO` to
`<owner>/redzone-releases-sandbox` and `GITHUB_RELEASES_TOKEN` to the output of `gh auth token`
(a local stand-in for the production token). The dev server reads the file at start; ask the owner to
restart it, since an agent must not.

Open each artboard on the canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, the Carreira
page) beside the page, at the same width, and compare composition, spacing, colours, icons,
headings and the three states:

1. Open the account menu in the header: "What's new" sits next to Profile, with the artboard's icon
   ("Menu da conta · What's new (RED-121)"). Click it: the browser lands on `/play/about` scrolled to
   the "What's new" section; the address ends with `#whats-new`.
2. The section lists 5 releases, newest first: 2.5.0, 2.4.0, 2.3.1, 2.3.0, 2.2.0; v2.1.0, v2.0.1
   and the v1.x ones from section 3 are not shown. Each shows its version, its date (`Nov 25, 2026` for 2.5.0) and its items, and no
   pull request number, commit or `RED-n` key. ("About · novidades (RED-121)")
3. The Version line in Technical Details reads `2.5.0`, not `1.0.0`.
4. Phone width and the light theme: the same page ("About · novidades, celular, tema claro
   (RED-121)").
5. Remove `GITHUB_RELEASES_TOKEN` from `.env.development.local` and wait for a restart (and 60 seconds
   for the failure cache): the page is the page of today, with no section, no Version line and no
   error text ("About · sem a seção quando a leitura falha (RED-121)"). The menu item still shows
   and still lands on the page's top.
6. Create `v2.5.1` in the scratch repository with the same command shape, put the token back, and
   reload after 5 minutes: it is on top with no deploy of the site (SC-009).
7. In PostHog's live events (or the browser's network panel), clicking the menu item sent
   `feature_used` with `feature: header.whats_new_link` (needs `NEXT_PUBLIC_POSTHOG_KEY`; the test
   covers the call, so the panel check is enough).

Take a screenshot of each state next to its artboard for the pull request's validation notes. Delete
the scratch repository and the two variables when done.

## 5. After the merge, on the real repository

1. Check that `GITHUB_RELEASES_TOKEN` is in Vercel Production (section 1) before publishing.
2. Publish with `yarn ship <PR>` (or `yarn deploy:website` if #113 is not merged). The output ends
   with `Version: v1.x.y`.
3. On GitHub: a tag and a Release for the published commit, whose commit matches the one the script
   printed (SC-007), with the `Deploy`, `Changes` and `For players` sections. The first release
   lists only its own change and the earlier-history line.
4. Open `redzoneboss.com/play/about` signed in: one release in "What's new" (the first), the Version
   line equal to its version.
5. Publish the same commit again (`yarn deploy:website`): `Already released as v1.x.y`, no new tag
   (SC-004).
6. Remember the record states what was published, not what is live: a Vercel rollback is not
   recorded (FR-013).
