# Tasks: The Site Home Shows the Game's Big New Features

**Input**: Design documents from `specs/122-home-feature-highlights/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before its
code, except where a task says a test passes at once because an earlier task built the behaviour; the
Polish phase proves every test by removing the behaviour it covers (quickstart.md, revert check).

**Organization**: grouped by user story. Paths are written in full from the repository root. Tests run
with `yarn workspace @endzone/shared run test`, `yarn workspace @endzone/tools run test src/release`
and `yarn workspace @endzone/website run test <path>`. Add no comment that narrates a task or cites an
FR or task ID (the owner's rule); a comment is only for a non-obvious why. Never run the site's dev
server. Do not touch `scripts/deployWebsite.sh`, `package.json`, `specs/121-release-versioning/`,
`parseReleaseBody` or the About screen, page and menu.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline, the facts the plan relies on, and the design source, checked before code

- [x] T001 Install the worktree (`yarn install` in `.worktrees/red-122`) and run `yarn workspace @endzone/shared run test`, `yarn workspace @endzone/tools run test src/release` and `yarn workspace @endzone/website run test game/server/data/releases components/sitePage components/siteFrame "app/(site)"` for a green baseline; confirm `git diff origin/main --stat -- scripts/deployWebsite.sh package.json specs/121-release-versioning` is empty
- [x] T002 [P] Check, read-only, that the two Releases that exist have no highlights section: `gh release view v1.1.0 --json body --jq .body` and the same for `v1.1.1` hold no `## Home highlights` (FR-017); note the result in `specs/122-home-feature-highlights/research.md` under R12
- [x] T003 [P] Re-read the four artboards (the local copies named in the spec, or the canvas "Redzone Boss Admin", version 67) against the mapping table in `specs/122-home-feature-highlights/plan.md` and the `site` tokens in `packages/website/tailwind.config.ts`; note any difference in `specs/122-home-feature-highlights/research.md` under R8. If an artboard no longer matches what the plan says (the card link and the version badge are expected to differ, see the plan's deviations), stop and ask the owner

**Checkpoint**: baseline green, release bodies and design source known

---

## Phase 2: Foundational

**Purpose**: the shared body format, the header-line rule and the fake world every story uses

**CRITICAL**: no story starts before this phase is done. These are small pure rules, as in RED-121's
Foundational phase; their cases come from FR-001, FR-004, FR-006, FR-008, FR-009 and FR-023.

- [x] T004 [P] Add `HomeHighlight` (`headline`, `sentence`) and the optional `homeHighlights?: HomeHighlight[]` of `ReleaseBodyInput` to `packages/shared/src/types/releaseNotes.ts`, as in `data-model.md`
- [x] T005 [P] Define `HOME_HIGHLIGHTS_HEADING = 'Home highlights'`, `HOME_HIGHLIGHT_SEPARATOR = ' — '`, `HOME_HIGHLIGHT_HEADLINE_MAX = 40` and `HOME_HIGHLIGHT_SENTENCE_MAX = 140` in `packages/shared/src/constants/homeHighlights.ts`
- [x] T006 [P] Add the writer's cases first to `packages/shared/src/utils/formatReleaseBody.test.ts` (existing cases untouched): with no `homeHighlights`, and with an empty list, the body equals the string the current writer produces for the same input (compare with a literal copied from an existing case, byte for byte, trailing newline included); with two highlights the body ends `## For players`, its bullets, one blank line, `## Home highlights`, one blank line, `- <headline> — <sentence>` per highlight in order, and a final newline; the three existing sections keep their order
- [x] T007 Implement the optional section in `packages/shared/src/utils/formatReleaseBody.ts` (depends on T004, T005, T006)
- [x] T008 [P] Write the reader's test first in `packages/shared/src/utils/parseHomeHighlights.test.ts`: the round trip of `formatReleaseBody` gives the highlights back equal; a sentence containing `" — "` comes back whole (the split is at the first); `<script>x</script>` and `**x**` come back as text; a bullet with no separator, an empty headline or an empty sentence is skipped and the others stay; `\r\n` lines read; a body with no section gives `[]`; a body whose `## For players` is unreadable (no bullet) still gives its highlights; text outside the section, non-bullet lines under it and a hand-added note are ignored; the section ends at the next `## ` heading; `parseReleaseBody(body)` returns the same value for the same body with and without the section
- [x] T009 Implement `parseHomeHighlights(body)` in `packages/shared/src/utils/parseHomeHighlights.ts` (depends on T004, T005, T008)
- [x] T010 [P] Write the test of the date reader first in `packages/shared/src/utils/parseDeployedAt.test.ts`: the round trip of `formatReleaseBody` gives its `deployedAt` back; a missing `Deployed` line, a bad date (`2026-13-45T14:03:00Z`) and a `Deployed` line outside `## Deploy` give `undefined`; `\r\n` lines read; the result equals the `deployedAt` of `parseReleaseBody` for the same body whenever that returns one
- [x] T011 Implement `parseDeployedAt(body)` in `packages/shared/src/utils/parseDeployedAt.ts`, a new file that leaves `parseReleaseBody.ts` untouched (depends on T010)
- [x] T012 Run `yarn workspace @endzone/shared run test` and `yarn workspace @endzone/website run test transpilePackages`: the new shared files must pass SWC and the shared suite stays green (depends on T007, T009, T011)
- [x] T013 [P] Write the test of the header lines first in `packages/tools/src/release/readHeaderLines.test.ts`: the lines after the first line and before the first line starting `## `; a single-line and a multi-line HTML comment are removed; a text with no `## ` heading gives all lines after the first; an empty text gives none
- [x] T014 Implement `readHeaderLines(text)` in `packages/tools/src/release/readHeaderLines.ts` and make `packages/tools/src/release/parseSpecHeader.ts` use it, with no change of behaviour: `parseSpecHeader.test.ts` stays as it is and green (depends on T013)
- [x] T015 [P] Write the test of the line parser first in `packages/tools/src/release/parseHomeHighlight.test.ts`, one case per row of the table in `data-model.md`: no line gives `none`; the line in a single-line or multi-line comment gives `none`; the line after the first `## ` heading gives `none`; a valid line gives the trimmed pair; the label matched case-insensitively; empty text after the colon, no separator, empty headline, empty sentence, a headline of 41 characters and a sentence of 141 each give `invalid` with the exact reason text of `contracts/specHeaderLine.md` (and the real count); 40 and 140 characters are valid; characters counted as a reader sees them (an accented letter and an emoji count as one); two lines: the first decides; `**Player notes**: none` next to a valid line still gives the highlight; a sentence containing `" — "`; `<script>` and `**x**` kept as typed
- [x] T016 Add `SpecHighlightResult`, `SkippedHighlight` and `SpecHighlights` to `packages/tools/src/release/types.ts`, and implement `parseHomeHighlight(text)` in `packages/tools/src/release/parseHomeHighlight.ts` using `readHeaderLines` and the shared constants (depends on T005, T014, T015)
- [x] T017 [P] Write the test of the fake world's log first in `packages/tools/src/release/testing/fakeReleaseDeps.test.ts`: lines passed to `deps.log` are kept in order and returned by `lines()`; existing cases untouched
- [x] T018 Make `log` of the fake `ReleaseDeps` record its lines and add `lines()` to what `createFakeReleaseDeps` returns, in `packages/tools/src/release/testing/fakeReleaseDeps.ts` (depends on T017)

**Checkpoint**: the body format, the line rule and the fake world are ready; each has a green test

---

## Phase 3: User Story 1 - A feature marked as a highlight appears on the home after its deploy (Priority: P1) MVP

**Goal**: a spec that carries the line becomes a bullet in the Release's `## Home highlights`, the site
reads it through the one fetch and cache of the About page, and the home shows it in the new area, with
no edit to the home's code and no deploy of the site.

**Independent Test**: `recordRelease` over the fake world with a change that adds a spec carrying the
line gives a body with the section, and the same body, served by a fake `fetch`, renders in the area
(`homeAfterDeploy`). A deploy with no marked spec gives the body RED-121 writes today.

### Tests for User Story 1 (write first, see them fail)

- [x] T019 [P] [US1] Test the reader of the added specs in `packages/tools/src/release/readSpecHighlights.test.ts`, over the fake world with `adds`: an added spec with a valid line gives its highlight; each spec is read as of its change's commit; two specs added by one change and by two give the highlights in commit order; a path added by two changes counts once; an edited old spec (a change whose `addedSpecs` does not list it) adds none (passes at once once the reader walks `addedSpecs`; the revert check proves it); a spec with a refused line gives `skipped` with its path and reason and no highlight; a spec with no line adds nothing and no skipped entry; `**Player notes**: none` does not affect the result
- [x] T020 [P] [US1] Test the flow in `packages/tools/src/release/recordReleaseHighlights.test.ts` over the fake world (the style of `recordReleaseNew.test.ts`): a change that adds `specs/130-x/spec.md` with `**Home highlight**: Líderes da liga abrem o jogador — Clique em um nome no ranking da liga.` gives a Release body whose `## Home highlights` follows `## For players` with the exact bullet `- Líderes da liga abrem o jogador — Clique em um nome no ranking da liga.`, and `parseHomeHighlights(body)` returns the pair (leg one of FR-024); a deploy whose changes are a fix and an unmarked feature gives a body equal to the one `formatReleaseBody` makes with no `homeHighlights` and has no `## Home highlights` text; the finishing command: with the tag on GitHub, no Release and a change that adds a marked spec, `recordRelease` creates the Release with the section (completed record) and never edits an existing Release
- [x] T021 [P] [US1] Extend `packages/website/game/server/data/releases/fetchGithubReleases.test.ts`: change the four expected reads that compare the whole result so they include the `highlights` the read now carries (no assertion about `releases` or `failed` changes), and add cases: a release whose body (made with `formatReleaseBody` and `homeHighlights`) has two highlights gives `{ version, deployedAt, highlights }` with both in bullet order, the version from the tag without its `v` and `deployedAt` from the body's `Deployed` line; a usable release with none gives `{ version, deployedAt, highlights: [] }`; a body whose `Deployed` line is missing or invalid gives `deployedAt: undefined`; a draft and a tag that is not `v<int>.<int>.<int>` give no entry; a `null` body gives an empty entry; the highlights text with `<script>` stays text
- [x] T022 [P] [US1] Write `packages/website/game/server/data/releases/getLatestHighlights.test.ts` (mock `./fetchGithubReleases` as `getLatestReleases.test.ts` does): `getLatestReleases` then `getLatestHighlights` inside five minutes make one request; the first call of either fills both; the highlights come newest version first (`1.10.0` before `1.9.0`); and add `highlights: []` to the `good()` helper and the failed-read literal of `packages/website/game/server/data/releases/getLatestReleases.test.ts` so its mocks type-check (its assertions stay as they are)
- [x] T023 [P] [US1] Test the selection's basic order in `packages/website/components/highlightsSection/selectHomeHighlights.test.ts`: releases newest first, each release's highlights in bullet order, flattened, each highlight carrying the `version` and `deployedAt` of the release it came from; none gives none
- [x] T024 [P] [US1] Test the cached reader in `packages/website/components/highlightsSection/readHomeHighlights.test.ts`, mocking `next/server` and `@game/server/data/releases/getLatestReleases` as `readGameButtonState.test.ts` does: it gives the selection of what `getLatestHighlights` returns; it reads only after `connection()` resolves
- [x] T025 [P] [US1] Test the area in `packages/website/components/highlightsSection/highlightsSection.test.tsx` (jsdom, `prerender` as in `sitePage.test.tsx`, `readHomeHighlights` mocked): with three highlights, `<section id="novidades">` with the eyebrow `NOVIDADES NO JOGO`, the `h2` `O que chegou ao jogo` and three cards, each an `h3` with the headline and a `p` with the sentence, in order; each card shows its version chip (`v1.5.0`) and its date (`25 nov 2026`) above the headline, and a card whose `deployedAt` is `undefined` shows the chip and no date; no link and no button inside the area; no commit or address text; a `<script>` headline and a `**x**` sentence render as typed text; one and two highlights render one and two cards
- [x] T026 [P] [US1] Pin the date format first in `packages/website/components/highlightsSection/formatHighlightDate.test.ts`: `2026-11-25T14:03:00Z` gives `25 nov 2026`; `2026-11-25T23:30:00Z` still gives `25 nov 2026` whatever the process time zone (run the case under `TZ=Pacific/Auckland` as well as `UTC`); `2026-09-03T10:00:00Z` gives `3 set 2026` (no zero-padded day, the month short and without its dot); not the plain `pt-BR` output `25 de nov. de 2026`
- [x] T027 [P] [US1] Write leg two of FR-024 in `packages/website/components/highlightsSection/homeAfterDeploy.test.tsx`: the literal Release body of leg one (copy of the example in `specs/122-home-feature-highlights/contracts/homeHighlights.md`, one highlight) as the body of a fake GitHub answer (`vi.stubGlobal('fetch', ...)`, `GITHUB_RELEASES_TOKEN` stubbed, `forgetLatestReleases()` before each, `next/server` mocked); the real `fetchGithubReleases`, `getLatestHighlights`, `readHomeHighlights` and `HighlightsSection` render the headline, the sentence, the chip `v1.5.0` (from the fake answer's `tag_name`) and the date `25 nov 2026` (from the body's `Deployed` line); the fake `fetch` was called once
- [x] T028 [P] [US1] Extend `packages/website/components/sitePage/sitePage.test.tsx` and `packages/website/app/(site)/page.test.tsx`: mock `@/components/highlightsSection/readHomeHighlights` (default `[]`, so every existing case keeps its meaning); in `sitePage.test.tsx` a case with three highlights puts the area between `features` and `faq` and shows their text; the existing order case with `[]` is unchanged

### Implementation for User Story 1

- [x] T029 [P] [US1] Implement `readSpecHighlights(deps, changes)` in `packages/tools/src/release/readSpecHighlights.ts`: walk the changes and each `addedSpecs` path in order, skip a path already seen, read it with `deps.git.readFileAt(change.sha, path)`, run `parseHomeHighlight`, return `{ highlights, skipped }` (depends on T016, T019)
- [x] T030 [US1] Call it from `packages/tools/src/release/recordRelease.ts` right after `readPlayerItems` and pass the highlights to `publishRecord`; give `publishRecord` in `packages/tools/src/release/publishRecord.ts` a fifth argument `homeHighlights: HomeHighlight[] = []` that `bodyOf` hands to `formatReleaseBody` (depends on T007, T020, T029)
- [x] T031 [P] [US1] Add `ReleaseHighlights`, and `highlights` on `GithubReleasesRead` and `CachedReleases`, in `packages/website/game/server/data/releases/types.ts`; make `fetchGithubReleases` in `packages/website/game/server/data/releases/fetchGithubReleases.ts` also return one `{ version, deployedAt: parseDeployedAt(body), highlights: parseHomeHighlights(body) }` per non-draft release with a `v<int>.<int>.<int>` tag (an empty list and no date for a `null` body), leaving how `releases` is built exactly as it is (depends on T009, T011, T021)
- [x] T032 [US1] In `packages/website/game/server/data/releases/getLatestReleases.ts` keep one cached value holding both lists, sorted newest version first, and export `getLatestHighlights(now?)` beside `getLatestReleases`, both through one internal function so one fetch and one expiry serve both (depends on T022, T031)
- [x] T033 [P] [US1] Add `newsEyebrow` (`NOVIDADES NO JOGO`) and `newsTitle` (`O que chegou ao jogo`) to `packages/website/lib/siteCopy/types.ts` and `packages/website/lib/siteCopy/siteCopyPtBr.ts`, after `ftTitle` and `features`
- [x] T034 [P] [US1] Create `packages/website/components/highlightsSection/highlightsAnchor.ts` (`HIGHLIGHTS_ANCHOR = 'novidades'`), `packages/website/components/highlightsSection/highlightColumns.ts` (the full Tailwind class string for 1, 2 and 3 cards from `plan.md`'s mapping table) and `packages/website/components/highlightsSection/components/highlightCard/highlightCard.tsx` with `types.ts`: an `li` with `flex flex-col gap-3 rounded-lg border border-t-[3px] border-site-edge border-t-site-amber bg-site-surface p-6`, a meta row above the headline (`flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13px] text-site-muted`) holding the version chip (`rounded bg-site-red px-2 py-0.5 font-display font-semibold tracking-[0.06em] text-white`, text `v` plus the version) and, when `deployedAt` is readable, the date from `formatHighlightDate`; the headline in an `h3` with the classes `FeaturesSection` uses and the sentence in a `p` with `m-0 text-[15px] text-site-body [text-wrap:pretty]`; no link, no commit, no address
- [x] T035 [P] [US1] Implement `formatHighlightDate(iso)` in `packages/website/components/highlightsSection/formatHighlightDate.ts`: `Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatToParts`, joined as day, month with its trailing dot removed, year, with the one-line reason for the by-parts build (depends on T026)
- [x] T036 [US1] Implement `packages/website/components/highlightsSection/selectHomeHighlights.ts` (flatten the releases newest first, each in bullet order, each highlight carrying its release's `version` and `deployedAt`, return all) and `packages/website/components/highlightsSection/readHomeHighlights.ts` (`cache(async () => { await connection(); return select(await getLatestHighlights()) })`, with the one-line reason for `connection()` first) (depends on T023, T024, T032, T035)
- [x] T037 [US1] Implement the async server component `HighlightsSection` in `packages/website/components/highlightsSection/highlightsSection.tsx`: `SiteSection id={HIGHLIGHTS_ANCHOR} className="bg-site-band" innerClassName="flex flex-col gap-8"`, `SectionHeading` with the two copy keys, and a `ul` with the grid classes of `highlightColumns.ts` holding the cards; `null` for none (depends on T025, T027, T033, T034, T036, T035)
- [x] T038 [US1] Add `<Suspense><HighlightsSection /></Suspense>` after `<FeaturesSection />` in `packages/website/components/sitePage/sitePage.tsx` and nothing else (depends on T028, T037)
- [x] T039 [US1] Run every US1 test and see it pass: `yarn workspace @endzone/tools run test src/release`, `yarn workspace @endzone/shared run test` and `yarn workspace @endzone/website run test game/server/data/releases components/highlightsSection components/sitePage "app/(site)"`; the About page's tests (`game/screens/aboutScreen app/play/about game/components/gameShell`) still pass untouched

**Checkpoint**: a marked feature reaches the rendered area through the fake deploy and the fake read; the
home with no highlight is still today's page

---

## Phase 4: User Story 2 - Only highlights show: no fixes, no tooling, no ordinary features (Priority: P1)

**Goal**: only a spec the change adds and that carries a valid line becomes a highlight; a refused line
is named in the release's output and never stops the release.

**Independent Test**: build the body for a deploy with a fix, a tooling spec, an unmarked feature, an
edited old spec and a commented line, and check there is no `## Home highlights`; add a malformed line
and check the printed reason and that the release is recorded.

### Tests for User Story 2 (write first)

- [x] T040 [P] [US2] Add flow cases to `packages/tools/src/release/recordReleaseHighlights.test.ts` (most pass at once because T029 and T030 built the rule; the revert check proves them): a deploy with a fix, a spec carrying `**Player notes**: none`, a feature spec with no line, an old spec that the change only edits and into which the line was added, and a spec whose line is inside an HTML comment gives a body with no `## Home highlights` and equal to the body with no highlights; a spec with both `**Player notes**: none` and a valid line stays out of `## For players` and is in `## Home highlights`; two highlighted specs give two bullets in commit order
- [x] T041 [US2] Add the printed-reason cases to `packages/tools/src/release/recordReleaseHighlights.test.ts` (fail until T042): a spec with no separator, one with a headline of 41 characters and one with a sentence of 141 each make `lines()` contain `Release: Home highlight skipped in <path>: <reason>` with the text of `contracts/specHeaderLine.md`, the outcome is `recorded`, the tag and the Release are made, and a valid highlight in the same deploy is still in the body; a deploy with only a refused line has no `## Home highlights` and the same body as no highlight

### Implementation for User Story 2

- [x] T042 [US2] In `packages/tools/src/release/recordRelease.ts`, log one `Release: Home highlight skipped in <path>: <reason>` line per entry of `skipped` through `deps.log` before publishing, never changing the outcome (depends on T030, T041)

**Checkpoint**: only marked, added, valid specs reach the body; a bad line is named and harmless

---

## Phase 5: User Story 3 - The area appears when there is something to show and disappears when there is not (Priority: P1)

**Goal**: no highlight, a failed read, a missing token or an old Release shape gives today's home, with
no empty heading and no error, no wait on the rest of the page, and no "NOVIDADES" in the header; with a
highlight both appear, from one value.

**Independent Test**: render the home with a fake reader returning highlights, none, a rejection and a
read that never resolves, and compare the page and its header.

### Tests for User Story 3 (write first, see them fail)

- [x] T043 [P] [US3] Add to `packages/website/components/highlightsSection/highlightsSection.test.tsx`: with `[]` nothing is rendered (no section, no `h2`, no eyebrow, no empty band, no message)
- [x] T044 [P] [US3] Add to `packages/website/components/highlightsSection/readHomeHighlights.test.ts`: a rejecting `getLatestHighlights` gives `[]`, writes one `[releases]` warning and does not throw
- [x] T045 [P] [US3] Test the header item in `packages/website/components/highlightsNavLink/highlightsNavLink.test.tsx` (`readHomeHighlights` mocked, `prerender`): with highlights an `a` named `NOVIDADES` with `href="/#novidades"` and the `className` it was given; with none nothing is rendered
- [x] T046 [P] [US3] Extend `packages/website/components/siteFrame/siteFrame.test.tsx` (mock `@/components/highlightsSection/readHomeHighlights`, default `[]`; render with `prerender` for the new cases): with highlights the header nav holds `PRÉVIA`, `RECURSOS`, `NOVIDADES`, `FAQ` in that order and the other links keep their addresses; with none the header holds today's three links and no `NOVIDADES`; the existing case keeps its assertions
- [x] T047 [P] [US3] Extend `packages/website/components/sitePage/sitePage.test.tsx` and `packages/website/app/(site)/page.test.tsx`: with `[]` the sections are exactly today's six (`top`, `preview`, ``, `features`, `faq`, ``) and the header has no `NOVIDADES`; with highlights the header has it and the area has the matching `id`; in `page.test.tsx`, with `readHomeHighlights` never resolving, `renderToString(<Home />)` still contains the hero, the lede, the sign-up form, `Do escritório à beira do campo` and the FAQ, and contains no `NOVIDADES`
- [x] T048 [P] [US3] Add to `packages/website/game/server/data/releases/fetchGithubReleases.test.ts` and `getLatestHighlights.test.ts`: a Release body made by today's `formatReleaseBody` with no `homeHighlights` (the shape of `v1.1.0` and `v1.1.1`) gives an entry with no highlights and the About list unchanged; a body with unreadable `## For players` and a highlight keeps its highlights while `releases` skips it; a hand-added `## Home highlights` section on an old body is read; a malformed bullet is skipped and the others stay; no token gives `[]` with no request; a non-200 gives `[]` and one `[releases]` warning and no retry for 60 seconds

### Implementation for User Story 3

- [x] T049 [P] [US3] Add `navNews` (`NOVIDADES`) to `packages/website/lib/siteCopy/types.ts` and `packages/website/lib/siteCopy/siteCopyPtBr.ts`, after `navFeatures`
- [x] T050 [US3] Create `packages/website/components/highlightsNavLink/highlightsNavLink.tsx` and `types.ts`: an async server component that awaits `readHomeHighlights()` and returns `null` for none, else `<a href={`/#${HIGHLIGHTS_ANCHOR}`} className={className}>{t.navNews}</a>`, a plain anchor like its neighbours (depends on T045, T049)
- [x] T051 [US3] In `packages/website/components/siteHeader/siteHeader.tsx` add `<Suspense><HighlightsNavLink className={NAV_LINK} /></Suspense>` between the `RECURSOS` and `FAQ` anchors, inside the `min-[760px]` group, and nothing else (depends on T046, T047, T050)
- [x] T052 [US3] Make `readHomeHighlights` in `packages/website/components/highlightsSection/readHomeHighlights.ts` catch any error, log one `[releases]` warning and return `[]` (depends on T044)

**Checkpoint**: every failure and every empty state leaves today's home; the header item follows the area

---

## Phase 6: User Story 4 - The home shows a few recent highlights, newest first (Priority: P2)

**Goal**: at most 3 highlights from the last 5 releases, newest first, none twice.

**Independent Test**: fake releases holding five highlights across three of the last five releases show
the newest three; a release older than the fifth is ignored; a repeated headline shows once.

### Tests for User Story 4 (write first, see them fail)

- [x] T053 [US4] Extend `packages/website/components/highlightsSection/selectHomeHighlights.test.ts`: five highlights across three of the last five releases give the three from the newest releases, newest release first and in bullet order within a release; a headline repeated in an older release shows once, from the newer, and the list then still holds three distinct highlights when more exist; the repeat is judged on the trimmed headline and a different spelling is a different headline; a release older than the fifth is ignored even when it is the only one with a highlight; releases with no highlights count toward the five; fewer than three give fewer; none gives none

### Implementation for User Story 4

- [x] T054 [US4] Tighten `packages/website/components/highlightsSection/selectHomeHighlights.ts`: keep the first `HOME_RELEASE_WINDOW = 5` releases, drop a trimmed headline already taken, keep the first `HOME_HIGHLIGHT_LIMIT = 3`, constants named in the file (depends on T053)

**Checkpoint**: the area stays short and current

---

## Phase 7: User Story 5 - The owner marks a highlight in a way that is easy to find (Priority: P2)

**Goal**: the spec template and the docs say what the line is, where it goes, the language, the limits,
and that a new highlight needs no change to the home.

**Independent Test**: read the template and the docs; run the line parser against the template's own
text and see it ignored.

### Tests for User Story 5 (write first, see it fail)

- [x] T055 [US5] Add to `packages/tools/src/release/parseHomeHighlight.test.ts` a case that reads `.specify/templates/overrides/spec-template.md` (as `parseSpecHeader.test.ts` does): the template contains `Home highlight`, `Portuguese`, `40` and `140`, and `parseHomeHighlight(template)` is `none`

### Implementation for User Story 5

- [x] T056 [US5] Add the commented optional line of `specs/122-home-feature-highlights/contracts/specHeaderLine.md` ("The template text") right after the `**Player notes**` comment in `.specify/templates/overrides/spec-template.md` (depends on T055)
- [x] T057 [P] [US5] Add a "Home highlights" bullet to the Releases section of `README.md` (after the "What players read" bullet): what the line is, where it goes (the header, before the first `##` heading), that it is Portuguese, the 40 and 140 limits, that the Release gets a `## Home highlights` section from it, that the home shows up to 3 from the last 5 releases within the 5 minute cache time, that a refused line is printed and skipped, and that a new highlight needs no change to the home's code; extend the token bullet so it also says the home's area and its header item disappear without the token
- [x] T058 [P] [US5] Add a sentence to the Workflow bullet of `CLAUDE.md` that mentions `**Player notes**: none`: a feature worth a headline on the site's home carries `**Home highlight**: <headline> — <sentence>` in Portuguese in its spec header (limits 40 and 140), and the Release and the home pick it up with no change to the home's code
- [x] T059 [P] [US5] Extend the comment above `GITHUB_RELEASES_TOKEN` in `.env.example` so it also names the home's highlights area and header item as readers of the same Releases

**Checkpoint**: the line is findable in the template and in the docs

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: the revert check, the full suites, the browser check and the CI run

- [x] T060 Revert check, `@endzone/shared`: for each shared row of the table in `specs/122-home-feature-highlights/quickstart.md` (the heading with no highlight, the section order and separator, the reader's last-separator split and empty-part skipping, the dependence on `## For players`, markup and `\r`, the round trip, the leak into the About items), remove or break the behaviour in `packages/shared/src/utils/formatReleaseBody.ts` or `parseHomeHighlights.ts`, run `yarn workspace @endzone/shared run test`, see the named test fail, restore and see it pass; record the failing test names for the pull request
- [x] T061 Revert check, `@endzone/tools`: for each tools row of the table (`readHeaderLines` and comments, `parseHomeHighlight` separator and limits and first-line-wins, the template's example, `readSpecHighlights` added-only, once per path and order, `recordRelease` passing the highlights, the empty section, the finishing command, the refused-line print, `Player notes` independence), remove or break the behaviour in `packages/tools/src/release/`, run `yarn workspace @endzone/tools run test src/release`, see the named test fail, restore and see it pass; record the names
- [x] T062 Revert check, website server: for each row of the table about `fetchGithubReleases` and `getLatestReleases` (highlights returned with their version and date, one entry per usable release, unreadable `## For players`, one fetch and one cache, newest first, the failure window), break the behaviour in `packages/website/game/server/data/releases/`, run `yarn workspace @endzone/website run test game/server/data/releases`, see the named test fail, restore and see it pass; confirm every assertion about `releases` in the existing tests still passes unchanged; record the names
- [x] T063 Revert check, website components: for each row about `selectHomeHighlights`, `readHomeHighlights`, `HighlightsSection`, `HighlightsNavLink`, `SiteHeader`, `SitePage`, the page and `homeAfterDeploy` (window, limit, dedupe, `connection()` first, the catch, no link, the version chip and the date, the date format, text only, section order, the home not waiting, the item only with highlights, the chain), break the behaviour under `packages/website/components/`, run the commands of the table, see the named test fail, restore and see it pass; record the names
- [x] T064 Measurement (constitution VI): confirm nothing is added to `packages/website/lib/analytics/eventCatalog.ts`, `eventProperties.ts`, `featureCatalog.ts` or `dashboards/` (`git diff origin/main --stat -- packages/website/lib/analytics` is empty), that the header item is a plain `<a>` like its neighbours, and that `yarn workspace @endzone/website run test lib/analytics` is green; no `/sync-dashboards` is needed after the merge
- [x] T065 Confirm the untouched paths: `git diff origin/main --stat -- scripts/deployWebsite.sh package.json specs/121-release-versioning packages/website/game/screens packages/website/app/play packages/shared/src/utils/parseReleaseBody.ts packages/shared/src/utils/parseReleaseBody.test.ts` prints nothing, and `git diff origin/main --stat` shows no workflow, migration or table; every hunk maps to a task
- [x] T066 Run the full suites at the tip: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`, and `yarn workspace @endzone/website run test transpilePackages`; fix only what this change broke, in lines this change touches
- [ ] T067 Run `specs/122-home-feature-highlights/quickstart.md` section 3 (the release step against a scratch repository) and record the Release body, the printed reason and the finishing-command result
      Not run: section 3 creates a real GitHub sandbox repository, tag and Release, so it was skipped; the release step is covered by the `@endzone/tools` tests (`recordReleaseHighlights.test.ts`).
- [ ] T068 Run `specs/122-home-feature-highlights/quickstart.md` section 4 in the Orca browser: the three states and the phone, the header item and its anchor, the text-only check, the one-card and two-card layouts, the missing-token and no-highlight states on `/`, `/privacy`, `/partners` and `/supporters`, the About page unchanged, and the artboards beside the page; check the version chip and the date `25 nov 2026` against the artboard; list every difference from the artboards as intentional (the card link, `li` for `article`, the two-card layout, the site's breakpoint and fonts) or a gap to fix
- [ ] T069 Open the pull request titled `RED-122: <title>`, then run `yarn ci:local` on its pushed head and report the `local-ci` status; this feature is not a highlight itself and carries no `**Player notes**: none` line

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none; T002 and T003 run in parallel with T001
- **Foundational (Phase 2)**: after Setup; blocks every story. Shared first (T004 to T012, including the date reader of the card), then the
  header-line rule (T013 to T016) and the fake's log (T017, T018), which are independent of the shared
  tasks except that T016 needs T005
- **User Story 1 (Phase 3)**: after Foundational. Tools half (T019, T020, T029, T030) and site half
  (T021 to T028, T031 to T038) are independent until T039
- **User Story 2 (Phase 4)**: after T030 (it extends `recordRelease.ts` and the same test file)
- **User Story 3 (Phase 5)**: after User Story 1 (it extends the section, the reader and the page);
  independent of User Story 2
- **User Story 4 (Phase 6)**: after T036 (it tightens the selection)
- **User Story 5 (Phase 7)**: after T016 (the parser) and independent of the site; T057 to T059 can run
  any time after T016
- **Polish (Phase 8)**: after every story

### Within Each Story

- Tests are written and seen failing before the code (the cases marked "passes at once" are proven by the revert check)
- `types.ts`, copy and constants before the components that import them
- `selectHomeHighlights` and `readHomeHighlights` before `HighlightsSection`, `HighlightsSection` before the `SitePage` edit

### Parallel Opportunities

- T002 and T003 with T001
- T004, T005, T006, T008, T010, T013, T015 and T017 are different files and run together
- In User Story 1, T019 to T028 are different files and run together; T029, T031, T033, T034 and T035 run together
- In User Story 3, T043 to T048 run together (T043 and T044 extend files written in User Story 1)
- T057, T058 and T059 run together

### Parallel Example: User Story 1

```text
Task: "Test the reader of the added specs in packages/tools/src/release/readSpecHighlights.test.ts"
Task: "Extend packages/website/game/server/data/releases/fetchGithubReleases.test.ts"
Task: "Test the area in packages/website/components/highlightsSection/highlightsSection.test.tsx"
Task: "Write leg two of FR-024 in packages/website/components/highlightsSection/homeAfterDeploy.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 (Setup), Phase 2 (Foundational)
2. Phase 3 (User Story 1), then stop and validate: the body, the fake read and the rendered area
3. Phase 5 (User Story 3) is the next must-have before any deploy: without it a failed read or an empty
   state has no tests and the header item does not exist; ship User Stories 1, 2 and 3 together

### Incremental Delivery

1. Setup + Foundational: the format and the rules exist
2. User Story 1: a marked feature reaches the home
3. User Story 2: only valid, added, marked specs; a refused line is named
4. User Story 3: empty and failed states are today's page; the header item follows the area
5. User Story 4: at most 3 from the last 5, no repeats
6. User Story 5: template and docs
7. Polish: revert check, full suites, browser, `yarn ci:local`

---

## Notes

- [P] tasks = different files, no dependency on an incomplete task
- Existing tests are edited only where the plan says so (T021, T022, T028, T046, T047 and the shared
  writer's new cases in T006); none of their assertions about the About page changes
- Commit after each task or logical group; the pull request carries `specs/122-home-feature-highlights/`
- No task changes the deploy hook, the version rule, the tag, the database or the analytics
