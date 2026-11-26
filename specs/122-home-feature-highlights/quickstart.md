# Quickstart: Home Highlights

Run from `.worktrees/red-122` after `yarn install` (a new worktree has none). The release step has no
screen: its result is a Release body on GitHub and lines in the terminal. The home and its header are
checked in the Orca browser against the artboards.

Never start the site's dev server (`CLAUDE.md`): it is already running. Find its port with
`lsof -iTCP -sTCP:LISTEN` if it is not 3000, and the folder it serves with
`lsof -a -p <pid> -d cwd` (it must be this worktree for section 4).

## 1. Prerequisites

RED-121 is on `main`. `GITHUB_RELEASES_TOKEN` is already in the Vercel project's Production
environment, or the area is simply absent (spec Assumptions). Nothing new for the owner to set up:
no token, no variable, no workflow.

## 2. Automated

```bash
# The body writer, the section's reader and the round trip (shared)
yarn workspace @endzone/shared run test

# The release step: the line's parser, the added-spec reader, the flow, the finishing command
yarn workspace @endzone/tools run test src/release

# The site: the GitHub read and its one cache (server project)
yarn workspace @endzone/website run test game/server/data/releases

# The site: selection, the cached reader, the area, the header item, the home and the frame
yarn workspace @endzone/website run test components/highlightsSection components/highlightsNavLink components/sitePage components/siteFrame "app/(site)" lib/siteCopy

# The About page keeps working (nothing of it changed)
yarn workspace @endzone/website run test game/screens/aboutScreen app/play/about game/components/gameShell

# Next compiles shared from source with SWC: the new shared files must pass it
yarn workspace @endzone/website run test transpilePackages

# Before the commit (constitution II and the quality gates)
yarn test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

`yarn test` covers every touched workspace (tools, shared, website). No test calls GitHub, and none
waits for real time.

Three things that must hold on the final diff:

```bash
git diff origin/main --stat -- scripts/deployWebsite.sh specs/121-release-versioning package.json
git diff origin/main --stat -- packages/website/game/screens packages/website/app/play packages/shared/src/utils/parseReleaseBody.ts packages/shared/src/utils/parseReleaseBody.test.ts
git diff origin/main -- .env.example
```

The first two print nothing (the deploy script, RED-121's contracts, `package.json`, the About screen,
page and menu, and `parseReleaseBody` with its test are untouched); the third shows only the comment
above `GITHUB_RELEASES_TOKEN`.

### Revert check (FR-025, constitution II)

Each row: remove or break the behaviour in the source, run the command in the last column, see the
named test fail, restore, see it pass. Record the failing test names in the pull request. A test
marked "passes at once" was green as soon as written because an earlier task built the behaviour;
this table is what proves it.

| Behaviour removed                                                                                     | Test that must fail (file: case)                                                                                                                                                                                      | Run                                                                                          |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `formatReleaseBody` writes the heading even with no highlight                                         | `formatReleaseBody`: no highlight gives the body RED-121 writes, byte for byte                                                                                                                                        | `yarn workspace @endzone/shared run test`                                                    |
| the section is written before `## For players` or the separator is not `" — "`                        | `formatReleaseBody`: the section follows `## For players`, one bullet per highlight                                                                                                                                   | same                                                                                         |
| `parseHomeHighlights` splits at the last separator, or keeps a bullet with an empty part              | `parseHomeHighlights`: a sentence with `" — "`; a malformed bullet is skipped, the others stay                                                                                                                        | same                                                                                         |
| `parseDeployedAt` reads another line, a bad date or a `Deployed` outside `## Deploy`                  | `parseDeployedAt`: the round trip of `formatReleaseBody`; a bad or missing date gives `undefined`; `\r\n` lines                                                                                                       | `yarn workspace @endzone/shared run test`                                                    |
| the reader needs `## For players` to be readable                                                      | `parseHomeHighlights`: a body with unreadable `## For players` still gives its highlights                                                                                                                             | same                                                                                         |
| the reader returns markup, or trims `\r`                                                              | `parseHomeHighlights`: `<script>`/`**x**` stay text; `\r\n` lines read                                                                                                                                                | same                                                                                         |
| the writer and the reader drift                                                                       | `parseHomeHighlights`: the round trip of `formatReleaseBody`                                                                                                                                                          | same                                                                                         |
| the new section leaks into the About page's items                                                     | `parseHomeHighlights`: `parseReleaseBody` returns the same items with and without the section                                                                                                                         | same                                                                                         |
| `readHeaderLines` stops removing comments or stops at the first `## `                                 | `readHeaderLines` and `parseHomeHighlight`: a commented line and a line after a heading give none                                                                                                                     | `yarn workspace @endzone/tools run test src/release`                                         |
| `parseHomeHighlight` splits at the wrong separator or skips a limit                                   | `parseHomeHighlight`: the table of `data-model.md` (each reason, 40 and 140, the first line wins, both opt-out and line)                                                                                              | same                                                                                         |
| the template's example counts as a highlight                                                          | `parseHomeHighlight`: the spec template override gives none and names the limits and Portuguese                                                                                                                       | same                                                                                         |
| `readSpecHighlights` reads an edited spec (not only added ones)                                       | `readSpecHighlights`: an edited old spec adds none (passes at once; this row proves it)                                                                                                                               | same                                                                                         |
| a spec added by two changes counts twice                                                              | `readSpecHighlights`: one highlight for one path                                                                                                                                                                      | same                                                                                         |
| the order of the changes is lost                                                                      | `readSpecHighlights` and `recordReleaseHighlights`: two specs give two bullets in commit order                                                                                                                        | same                                                                                         |
| `recordRelease` does not pass the highlights to the body                                              | `recordReleaseHighlights`: the body has `## Home highlights` after `## For players` with the headline and the sentence                                                                                                | same                                                                                         |
| a deploy with no highlight gets an empty section                                                      | `recordReleaseHighlights`: the body equals today's (a deploy with a fix, a tooling spec and an unmarked feature)                                                                                                      | same                                                                                         |
| the finishing command forgets the section                                                             | `recordReleaseHighlights`: a tag on GitHub and no Release gets the section when the Release is created                                                                                                                | same                                                                                         |
| a refused line fails or stops the release, or prints nothing                                          | `recordReleaseHighlights`: a malformed and an over-long line print the spec and the reason, the release is recorded                                                                                                   | same                                                                                         |
| `Player notes: none` hides the highlight                                                              | `recordReleaseHighlights`: a spec with both stays out of `## For players` and still highlights                                                                                                                        | same                                                                                         |
| `fetchGithubReleases` stops returning highlights, or drops a release with none                        | `fetchGithubReleases` (new cases): one entry per usable release, empty for none; a draft and a bad tag skipped                                                                                                        | `yarn workspace @endzone/website run test game/server/data/releases`                         |
| a release with unreadable `## For players` loses its highlights                                       | `fetchGithubReleases`: its highlights stay while the About list skips it                                                                                                                                              | same                                                                                         |
| the home triggers its own GitHub call, or the cache is not shared                                     | `getLatestHighlights`: `getLatestReleases` then `getLatestHighlights` make one request; the failure window is 60 seconds                                                                                              | same                                                                                         |
| the fetch drops a release's version or date, or reads the date from `published_at`                    | `fetchGithubReleases` (new cases): each entry carries `version` and the body's `Deployed` date, `undefined` for an unreadable one                                                                                     | `yarn workspace @endzone/website run test game/server/data/releases`                         |
| the order is not newest release first                                                                 | `getLatestHighlights`: `1.10.0` before `1.9.0`                                                                                                                                                                        | same                                                                                         |
| the window or the limit or the dedupe changes                                                         | `selectHomeHighlights`: five highlights over three releases give the newest 3; a repeated headline shows once from the newer; a release older than the 5th is ignored; releases without highlights count toward the 5 | `yarn workspace @endzone/website run test components/highlightsSection`                      |
| the card's date is formatted in the server's zone, as `25 de nov. de 2026`, or with a zero-padded day | `formatHighlightDate`: `2026-11-25T14:03:00Z` gives `25 nov 2026`, `2026-11-25T23:30:00Z` still `25 nov 2026`, `2026-09-03T10:00:00Z` gives `3 set 2026`                                                              | `yarn workspace @endzone/website run test components/highlightsSection`                      |
| a selected highlight loses its release's version or date                                              | `selectHomeHighlights`: each highlight carries the `version` and `deployedAt` of the release it came from                                                                                                             | same                                                                                         |
| `readHomeHighlights` reads the clock before `connection()`                                            | `readHomeHighlights`: it reads only after the request is known                                                                                                                                                        | same                                                                                         |
| a failed or throwing read shows an error or a heading                                                 | `readHomeHighlights` (rejection gives `[]` and a warning) and `highlightsSection` (no area, no heading, no message)                                                                                                   | same                                                                                         |
| the area draws a link or markup, or drops the version chip or the date                                | `highlightsSection`: no link in the area; each card shows `v<version>` and `25 nov 2026`; a `<script>` headline is text                                                                                               | same                                                                                         |
| the area is not after "Recursos principais" and before the FAQ                                        | `sitePage`: the sections' order with and without highlights                                                                                                                                                           | `yarn workspace @endzone/website run test components/sitePage`                               |
| the home waits for the read                                                                           | `page`: the home serves its content while `readHomeHighlights` never resolves                                                                                                                                         | `yarn workspace @endzone/website run test "app/(site)"`                                      |
| the header item shows with no highlight, or is missing with one                                       | `highlightsNavLink`, `siteFrame`: `NOVIDADES` links `/#novidades` only with highlights; the other links are unchanged                                                                                                 | `yarn workspace @endzone/website run test components/highlightsNavLink components/siteFrame` |
| a marked feature does not reach the page                                                              | `homeAfterDeploy`: the body of a fake deploy through the fetch, the cache and the reader renders the headline and the sentence                                                                                        | `yarn workspace @endzone/website run test components/highlightsSection`                      |

## 3. The release step against a scratch repository (before the merge)

No real tag is made in this repository. The step works on whatever repository the current folder
belongs to, so it is run from a throwaway clone with real `git` and `gh`. Replace `<owner>` with the
GitHub account that will hold the scratch repository (the same one as in RED-121's quickstart; reuse
it if it still exists).

```bash
gh repo create <owner>/redzone-releases-sandbox --private --clone
cd redzone-releases-sandbox
git commit --allow-empty -m "chore: start"
git push -u origin HEAD
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
```

Make squash-style commits: a fix, a tooling spec with the opt-out, an unmarked feature, a highlighted
feature, a feature with a malformed line, and a feature with both lines.

```bash
git commit --allow-empty -m "fix(league): a kicker fix (#1)"
mkdir -p specs/900-sample-tooling
printf '# Feature Specification: A tooling spec\n\n**Player notes**: none\n\n## Summary\n' > specs/900-sample-tooling/spec.md
git add specs && git commit -m "RED-900: Ferramenta (#2)"
mkdir -p specs/901-plain
printf '# Feature Specification: A plain feature\n\n## Summary\n' > specs/901-plain/spec.md
git add specs && git commit -m "feat(plain): a plain feature (#3)"
mkdir -p specs/902-leaders
printf '# Feature Specification: League leaders open the player\n\n**Home highlight**: Líderes da liga abrem o jogador — Clique em um nome no ranking da liga e veja a temporada dele.\n\n## Summary\n' > specs/902-leaders/spec.md
git add specs && git commit -m "feat(leaders): leaders link to the player (#4)"
mkdir -p specs/903-bad
printf '# Feature Specification: A feature with a bad line\n\n**Home highlight**: Um título sem separador\n\n## Summary\n' > specs/903-bad/spec.md
git add specs && git commit -m "feat(bad): a feature with a bad line (#5)"
mkdir -p specs/904-both
printf '# Feature Specification: A tool that is also news\n\n**Player notes**: none\n**Home highlight**: Extra point bloqueado — O chute pode ser bloqueado na linha de scrimmage, com a frequência da NFL.\n\n## Summary\n' > specs/904-both/spec.md
git add specs && git commit -m "feat(both): both lines (#6)"
git push
```

Run the step on the last commit, from the scratch clone, with the worktree's code:

```bash
npx --no-install tsx /Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-122/packages/tools/src/release/release.ts --commit HEAD --url https://example.vercel.app
```

Expect:

- A line `Release: Home highlight skipped in specs/903-bad/spec.md: no " — " between the headline and the sentence`, then `Released v1.1.0: <address>` and `Version: v1.1.0`, exit code 0. The tag `v1.0.0` made above is what lets the Release list all six commits.
- On GitHub, the Release body's `## For players` lists `A plain feature`, `League leaders open the player`, `A feature with a bad line` and `Fixes and improvements` (not the tooling spec's or the both-lines spec's title, which opted out), followed by `## Home highlights` with two bullets, the leaders one and then the extra point one, in commit order. No bullet for the plain, tooling or bad specs.
- Run the same command again: `Already released as v1.1.0`, nothing changes.
- A deploy with no marked spec: add `git commit --allow-empty -m "fix: another (#7)"`, push, run it:
  the new Release has no `## Home highlights` heading at all.
- Finish a record: delete only the Release in the scratch repository (`gh release delete v1.1.0
--yes`), leave the tag, run the same command again: it creates the Release, and its body has the
  section again.

Keep the scratch repository for section 4 and delete it afterwards
(`gh repo delete <owner>/redzone-releases-sandbox --yes`).

## 4. The home in the Orca browser

Seed the scratch repository's Releases by hand (each command is one Release in the documented
format; the home reads only the `## Home highlights` section). Seven releases, so the window of
five, the limit of three and the dedupe are all visible:

```bash
gh release create v2.0.0 --repo <owner>/redzone-releases-sandbox --title v2.0.0 --notes $'## Deploy\n\n- Deployed: 2026-11-01T10:00:00Z\n\n## For players\n\n- Fixes and improvements\n\n## Home highlights\n\n- Muito antigo — Esta novidade é de uma versão fora das cinco últimas.'
gh release create v2.1.0 --repo <owner>/redzone-releases-sandbox --title v2.1.0 --notes $'## Deploy\n\n- Deployed: 2026-11-05T10:00:00Z\n\n## For players\n\n- Fixes and improvements'
gh release create v2.2.0 --repo <owner>/redzone-releases-sandbox --title v2.2.0 --notes $'## Deploy\n\n- Deployed: 2026-11-10T10:00:00Z\n\n## For players\n\n- Real rosters\n\n## Home highlights\n\n- Elencos reais — Os 32 times com os jogadores da NFL.\n- Fotos dos jogadores — Cada jogador ganha a foto do elenco.'
gh release create v2.3.0 --repo <owner>/redzone-releases-sandbox --title v2.3.0 --notes $'## Deploy\n\n- Deployed: 2026-11-15T10:00:00Z\n\n## For players\n\n- Fixes and improvements'
gh release create v2.4.0 --repo <owner>/redzone-releases-sandbox --title v2.4.0 --notes $'## Deploy\n\n- Deployed: 2026-11-18T10:00:00Z\n\n## For players\n\n- The league leaders open the player page\n\n## Home highlights\n\n- Elencos reais — Repetido de propósito: aparece uma vez só.\n- Líderes da liga abrem o jogador — Clique em um nome no ranking da liga e veja a temporada dele e a posição entre os líderes.'
gh release create v2.4.1 --repo <owner>/redzone-releases-sandbox --title v2.4.1 --notes $'## Deploy\n\n- Deployed: 2026-11-22T10:00:00Z\n\n## For players\n\n- Fixes and improvements'
gh release create v2.5.0 --repo <owner>/redzone-releases-sandbox --title v2.5.0 --notes $'## Deploy\n\n- Deployed: 2026-11-25T10:00:00Z\n\n## For players\n\n- Extra point blocked\n\n## Home highlights\n\n- Extra point bloqueado — O chute pode ser bloqueado na linha de scrimmage, com a frequência da NFL.\n- <script>alert(1)</script> — **Texto puro** nunca vira marcação.'
```

The window is the five newest releases (`v2.5.0`, `v2.4.1`, `v2.4.0`, `v2.3.0`, `v2.2.0`); `v2.1.0`
and `v2.0.0` are outside it. Newest release first and in bullet order the candidates are `Extra point
bloqueado`, the `<script>` headline, `Elencos reais` (from `v2.4.0`, with its sentence "Repetido de
propósito..."), `Líderes da liga abrem o jogador`, `Fotos dos jogadores` and the older `Elencos reais` of
`v2.2.0`, which is dropped as a repeat. The home shows the first three: `Extra point bloqueado`, the
`<script>` headline and `Elencos reais`. `Líderes da liga abrem o jogador`, `Fotos dos jogadores` and
`Muito antigo` do not show.

In `.env.development.local` (git-ignored, never committed) set `GITHUB_RELEASES_REPO` to
`<owner>/redzone-releases-sandbox` and `GITHUB_RELEASES_TOKEN` to the output of `gh auth token` (a local
stand-in for the production token). The dev server reads the file at start; ask the owner to restart
it, since an agent must not.

Open each artboard on the canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, first page, to the
right of "Maintenance") beside the page at the same width, and compare composition, spacing, colours,
the heading words and the states:

1. `http://localhost:3000/` at desktop width ("Home · Novidades"): the area sits after "Recursos
   principais" and before the FAQ, with the eyebrow "NOVIDADES NO JOGO", the title "O que chegou ao
   jogo" and **three cards**, each with the version chip and the date above the headline and the sentence below
   (`v2.5.0` and `25 nov 2026` on the first two cards, `v2.4.0` and `18 nov 2026` on the third). The one
   documented difference from the artboard: **no "Jogar agora" link** on any card. Click inside a
   card: nothing happens (no link).
2. The header shows "NOVIDADES" between "RECURSOS" and "FAQ". Click it: the page scrolls to the
   area; the address ends with `#novidades`.
3. The `<script>` headline is shown as typed text, `**Texto puro**` with its asterisks, and no alert
   fires.
4. Phone width, 390 ("Home · Novidades, celular"): one column, the same cards; the header shows no
   "NOVIDADES" (the nav links hide below 760px, as on the artboard).
5. Reduce the scratch repository to one highlight (delete the releases except `v2.5.0` and edit it,
   or use a fresh repository) and reload after 5 minutes (or restart the server): one card in a column
   of at most 380px ("Novidades · estados", one highlight). With two, two columns of at most 380px
   (not drawn; the owner judges).
6. Remove `GITHUB_RELEASES_TOKEN` from `.env.development.local`, restart the dev server and open the
   home: it is today's page. No area, no heading, no empty band, no "NOVIDADES" in the header, no
   error text; "Recursos principais" is followed directly by the FAQ ("Novidades · estados", none).
   Open `/privacy`, `/partners` and `/supporters`: the same header, no item.
7. Put the token back, set `GITHUB_RELEASES_REPO` to a repository whose Releases have no
   `## Home highlights` section (the real one today: `v1.1.0` and `v1.1.1`): the home shows no area
   and no item; the game's About page (`/play/about`) still lists its releases.
8. Publish a new Release in the scratch repository with a new highlight and reload after 5 minutes: it
   is on the home with no deploy of the site (SC-001).
9. View the page source (or the Orca page's HTML): the area's text is in the server's HTML, and
   `/` still serves its first paint with the hero, the sign-up form and the FAQ before the area
   arrives (the dynamic hole).
10. The About page at `/play/about` with the same environment shows the same "What's new" list as
    before this change (SC-006).

Delete the scratch repository when done. Remove the two variables from `.env.development.local`.

## 5. After the push

```bash
yarn ci:local
```

Run it on the pushed head of the pull request (titled `RED-122: <title>`); it runs every CI job on a
clean copy of the commit and posts the `local-ci` status the owner reads before `yarn ship <PR>`. After
the merge, `yarn ship` or `yarn deploy:website` records the release; the home then shows a highlight
as soon as a spec that carries the line ships. This feature itself is not a highlight (it carries no
`**Home highlight**` line) and carries no `**Player notes**: none` line.
