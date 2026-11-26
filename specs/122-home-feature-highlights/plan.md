# Implementation Plan: The Site Home Shows the Game's Big New Features

**Branch**: `lpansarini/red-122-site-a-home-mostra-as-novidades-grandes` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/122-home-feature-highlights/spec.md`

## Summary

A spec marks itself as a home highlight with one header line, `**Home highlight**: <headline> —
<one sentence>`, in Portuguese. The release step (RED-121) reads that line from each spec a deploy
adds and writes the highlights into a new optional `## Home highlights` section of the GitHub Release
body. The site reads the same Releases, through the same fetch and the same 5 minute cache as the
game's About page, and the home shows up to 3 highlights from the last 5 releases in a new area
after "Recursos principais". The header gets a "NOVIDADES" item that exists only while the area does.
Nothing is written to `main`, no table, no workflow, no credential.

- **Marking and writing** (`packages/tools/src/release/`, `@endzone/shared`): a pure parser for the
  header line (`parseHomeHighlight.ts`, with the reasons it gives for a line it refuses), a reader
  of the added specs (`readSpecHighlights.ts`, a sibling of `readPlayerItems.ts` that leaves it
  untouched), and one optional input on `formatReleaseBody`. With no highlight the section is not
  written and the body is byte for byte today's (research R1, R2, R3).
- **Reading it back** (`@endzone/shared`): `parseHomeHighlights(body)`, separate from
  `parseReleaseBody`, so a release is read for its highlights whether or not its `## For players`
  is readable, and the About page's reader does not change (R4).
- **One fetch, one cache** (`packages/website/game/server/data/releases/`): `fetchGithubReleases`
  also returns each release's highlights (one entry per usable release, possibly empty, so a release
  with none still counts toward the window of 5); `getLatestReleases.ts` keeps one cache of both
  and exports `getLatestHighlights()` beside `getLatestReleases()` (R5).
- **The area and the header item, one reader** (`packages/website/components/`): both server
  components call `readHomeHighlights()`, a React-`cache`d reader that awaits `connection()` first,
  exactly like `readGameButtonState`. Both render inside `Suspense`, so the home keeps its static
  shell, and both come from the same answer within a request, so the header item cannot outlive the
  area (R6, R7). No client component, no context, no prop drilling.
- **Look**: the artboards' markup mapped onto the site's `site-*` tokens and `SiteSection`,
  `SectionHeading` and the card classes `FeaturesSection` and the sign-up card already use. One
  artboard detail is not built: the "Jogar agora" link on each card (FR-018a, owner). Each card
  keeps the artboard's version chip and date (FR-016, amended: the owner approved the card with
  both), the date in `pt-BR` UTC as `25 nov 2026` (R8).
- **Docs and template**: the spec template override, the README's Releases section, `CLAUDE.md`'s
  Workflow bullet and `.env.example`'s comment (FR-019).

## Technical Context

**Language/Version**: TypeScript 5 on Node 24; the release step runs with `tsx` (root script
`yarn release`); the site is Next 16.4, React 19, Tailwind 3 with `cacheComponents: true`.

**Primary Dependencies**: none new. `@endzone/shared` (already a dependency of tools and website,
compiled from source by Next, so its new files must pass SWC: `transpilePackages.test.ts`), the
global `fetch`, React's `cache`, `next/server`'s `connection`.

**Storage**: none. The Release body is the record; the site keeps the last read in module memory
(5 minutes, 60 seconds after a failure), the one cache the About page already uses.

**Testing**: Vitest 3. `@endzone/shared`: the body writer and the new reader, round trip. `@endzone/tools`:
the header-line parser, the highlight reader over the fake world of RED-121, and the flow through
`recordRelease`. `@endzone/website`: project `server` (the GitHub read and the shared cache, with an
injected `fetch`); project `site` (selection, the cached reader, the section, the header item, the
home page and the frame, with the reader replaced by a fake). No test calls GitHub.

**Target Platform**: the owner's macOS terminal (release step); Vercel's Node runtime and the browser
(the home).

**Project Type**: a CLI step in the tools workspace of a Yarn monorepo plus a section and a nav item
in the Next.js site.

**Performance Goals**: no GitHub call per page view: at most one read per server instance per 5
minutes, shared with the About page; the home's static shell, sign-up form and FAQ are served with
no wait on that read (the area and the item stream in from a dynamic hole, as the game button does).

**Constraints**:

- No commit to `main`, no workflow, no database table or migration, no `package.json` version, no
  Supabase access (FR-010, constitution V).
- `parseReleaseBody` and the About screen, page and menu are not touched; `releaseBody.md` of RED-121
  stays as it is (FR-008, FR-020, SC-006). The one shared module that changes on the site,
  `fetchGithubReleases`/`getLatestReleases`, keeps every output the About page reads.
- `scripts/deployWebsite.sh` is not touched.
- A site component never calls GitHub: it reads `getLatestHighlights()` through `readHomeHighlights`.
- Files follow `docs/STYLE_GUIDE.md`: camelCase, one job each, no `index`, no barrels, types in
  `types.ts`, components 200 lines, services 150, tests 300.

**Scale/Scope**: one maintainer, a few deploys a week, a handful of home views a minute. About 20
new source files with their tests across three workspaces, plus small edits to ten existing ones.

## Constitution Check

_GATE: passed before Phase 0 research; re-checked after Phase 1 design._

| Principle                                          | Verdict | How the plan meets it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear                         | Pass    | Branch and `specs/122-home-feature-highlights/` come from RED-122 and the spec copies the issue. Every task names its FR or story. The artboards decide the look; where an artboard and an FR disagreed (the card link) the owner decided and the spec was amended; the version chip and date are built as drawn (FR-016 amended, 2026-11-25). The plan changes no requirement.                                                                                                                                             |
| II. Tested rules (non-negotiable)                  | Pass    | Tests first in every story, each seen failing before its code. Every behaviour has a row in the revert check (quickstart.md): remove the behaviour, see the named test fail, restore. The full suites of tools, shared and website run before the commit. The statistical-band rule does not apply: nothing here is probabilistic. Tests assert what the owner reads (the Release body, the printed reason) and what the visitor sees (the rendered area and header), not internal state.                                   |
| III. Code organization                             | Pass    | camelCase folders and files named for one job; no `index`, no barrel; types in `types.ts`; sub-components under `components/<name>/`; every file within its size limit (largest planned: `fetchGithubReleases.ts` about 80 lines, `recordRelease.ts` about 90). Comments only for the non-obvious why (`connection()` first; the first `" — "` is the separator).                                                                                                                                                           |
| IV. Server-authoritative, deterministic simulation | N/A     | Touches no game rule, simulation or field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| V. Isolated environments and versioned data        | Pass    | No database access and no migration. The release step reaches GitHub only, the site reaches GitHub only, and no credential is added: the read-only `GITHUB_RELEASES_TOKEN` of RED-121 is reused.                                                                                                                                                                                                                                                                                                                            |
| VI. Measured features                              | Pass    | The spec's Measurement section says no new event, and why. The header's "NOVIDADES" item is a plain `<a>` like its neighbours (none of the header items uses `WrapperLink`), so it sends nothing, as they do (FR-021); no entry in `eventCatalog.ts`, `featureCatalog.ts` or `dashboards/` changes, `catalogCoverage.test.ts` stays green, and no `/sync-dashboards` is needed. The spec records the limit (no count of views) and the first thing to add if the owner wants one. The release tooling is a maintainer tool. |

Re-check after design: unchanged. The deliberate costs are listed under Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/122-home-feature-highlights/
├── plan.md              # This file
├── research.md          # Decisions and alternatives (R1 to R12)
├── data-model.md        # HomeHighlight, the section, the parse results, the site's read model
├── quickstart.md        # Automated commands, revert check, scratch-repository and browser checks
├── contracts/
│   ├── homeHighlights.md   # The `## Home highlights` Release body section (FR-020)
│   ├── specHeaderLine.md   # The `**Home highlight**` line, its limits, the printed reasons, the template text
│   └── siteHomeArea.md     # The site's reader, the area, the header item, the copy keys, the anchor
├── spec.md
└── tasks.md             # Written by /speckit-tasks
```

### Source Code (repository root)

Every path exists or is new in the right folder. `(+ .test)` marks a new test beside a new file;
edits to existing files are marked `edit`.

```text
README.md                                             # edit: Releases section, the Home highlight line
CLAUDE.md                                             # edit: Workflow bullet on Releases
.env.example                                          # edit: the comment above GITHUB_RELEASES_TOKEN
.specify/templates/overrides/spec-template.md         # edit: the commented optional Home highlight line

packages/shared/src/
├── types/releaseNotes.ts                             # edit: HomeHighlight; ReleaseBodyInput.homeHighlights?
├── constants/homeHighlights.ts                       # heading, separator, headline and sentence limits
└── utils/
    ├── formatReleaseBody.ts (+ test edit)            # edit: the optional section, after For players
    ├── parseHomeHighlights.ts (+ .test.ts)           # new: the section's reader; round trip with the writer
    └── parseDeployedAt.ts (+ .test.ts)               # new: the body's Deployed line, for the card's date

packages/tools/src/release/
├── readHeaderLines.ts (+ .test.ts)                   # new: the header's lines, comments removed (one reading for both rules)
├── parseSpecHeader.ts                                # edit: uses readHeaderLines; behaviour and tests unchanged
├── parseHomeHighlight.ts (+ .test.ts)                # new: the line -> none | highlight | invalid(reason)
├── readSpecHighlights.ts (+ .test.ts)                # new: highlights and skipped specs of a deploy's changes
├── recordRelease.ts                                  # edit: read highlights, print the skipped, pass them on
├── publishRecord.ts                                  # edit: optional homeHighlights argument into the body
├── types.ts                                          # edit: SpecHighlightResult, SkippedHighlight, SpecHighlights
├── recordReleaseHighlights.test.ts                   # new: the flow, US1 and US2 cases, the finishing command
└── testing/fakeReleaseDeps.ts (+ test edit)          # edit: record the log lines (`lines()`)

packages/website/game/server/data/releases/
├── types.ts                                          # edit: ReleaseHighlights; read and cache carry highlights
├── fetchGithubReleases.ts                            # edit: also maps each usable release's highlights
├── fetchGithubReleases.test.ts                       # edit: expected reads gain `highlights` (assertions otherwise unchanged)
├── getLatestReleases.ts                              # edit: one cache of both; exports getLatestHighlights
├── getLatestReleases.test.ts                         # edit: fixtures gain `highlights: []`
└── getLatestHighlights.test.ts                       # new: one fetch for both readers, order, failure

packages/website/components/
├── highlightsSection/
│   ├── highlightsSection.tsx (+ .test.tsx)           # async server component: the area, or null
│   ├── highlightsAnchor.ts                           # HIGHLIGHTS_ANCHOR = 'novidades'
│   ├── highlightColumns.ts                           # the grid class per number of cards
│   ├── readHomeHighlights.ts (+ .test.ts)            # connection() first, cache() per request, never throws
│   ├── formatHighlightDate.ts (+ .test.ts)            # 2026-11-25T14:03:00Z -> "25 nov 2026" (pt-BR, UTC)
│   ├── selectHomeHighlights.ts (+ .test.ts)          # window of 5 releases, dedupe, limit 3, order
│   ├── homeAfterDeploy.test.tsx                      # the chain: Release body -> fake fetch -> reader -> rendered area
│   └── components/highlightCard/
│       ├── highlightCard.tsx
│       └── types.ts
├── highlightsNavLink/
│   ├── highlightsNavLink.tsx (+ .test.tsx)           # async server component: the NOVIDADES link, or null
│   └── types.ts
├── siteHeader/siteHeader.tsx                         # edit: Suspense + HighlightsNavLink between RECURSOS and FAQ
├── sitePage/sitePage.tsx                             # edit: Suspense + HighlightsSection after FeaturesSection
├── sitePage/sitePage.test.tsx                        # edit: mock the reader; new cases
├── siteFrame/siteFrame.test.tsx                      # edit: mock the reader
└── ../app/(site)/page.test.tsx                       # edit: mock the reader; the home serves without waiting for it
packages/website/lib/siteCopy/
├── types.ts                                          # edit: navNews, newsEyebrow, newsTitle
└── siteCopyPtBr.ts                                   # edit: 'NOVIDADES', 'NOVIDADES NO JOGO', 'O que chegou ao jogo'
```

**Structure Decision**: the writer's input and the section's reader are in `@endzone/shared` beside
`formatReleaseBody` and `parseReleaseBody`, the one package the release step and the site both
depend on, so a round-trip test keeps them equal (FR-008). The header-line rule is in the release
step because only it reads specs. The site's fetch and cache stay where RED-121 put them
(`game/server/data/releases/`), because the About page and the home must share one call and one
cache (FR-014); the home's own code is under `components/`, as every section of the home is. A
React server component never imports GitHub code: `readHomeHighlights` is the only door.

## How the header learns about the highlights (FR-018)

The header is a server component (`siteHeader.tsx`, no `'use client'`), rendered by `SiteFrame` on the
home and on the privacy, partners and supporters pages. It already hosts a dynamic hole:
`<Suspense><GameButtonSlot /></Suspense>`. The "NOVIDADES" item follows the same pattern:

- `HighlightsNavLink` is an async server component that awaits `readHomeHighlights()` and returns
  `null` when the list is empty, or `<a href="/#novidades" className={className}>{t.navNews}</a>`.
- `HighlightsSection` awaits the same `readHomeHighlights()` and returns `null` when the list is
  empty.
- `readHomeHighlights` is wrapped in React's `cache`, so within one request both calls get the one
  answer, and across requests both read the one 5 minute cache of `getLatestHighlights`. An item with
  no area, or an area with no item, is not reachable: they are two renderings of one value.

No client state, no context, no props through `SiteFrame`, no second fetch. The item sits between
"RECURSOS" and "FAQ" as on the artboard, inside the nav's `min-[760px]` group, so on a phone it is
hidden with its neighbours, as the artboard "Home · Novidades, celular" shows. It appears on every
site page that has the header, because its neighbours do (they link to `/#preview`, `/#features`);
its address `/#novidades` leads home. Chosen over a header prop or a client component in research R7.

## Artboards mapped to the site

Sources: `Home.dc.html`, `HomeNewsSection.dc.html`, `HomeNewsStates.dc.html`, `HomePhone.dc.html`
(local copies; canvas "Redzone Boss Admin", version 67).

| Artboard                                                                                                                                 | Built as                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `section#novidades`, bg `#140707`, border-bottom `#2a1313`                                                                               | `SiteSection id={HIGHLIGHTS_ANCHOR}` with `className="bg-site-band"` (its `border-b border-site-rule` is the default)                                                                                            |
| padding `104px 20px` (desktop), `64px 20px` (phone)                                                                                      | `SiteSection`'s own `px-5 py-16 min-[760px]:py-[104px]`                                                                                                                                                          |
| inner `max-width: 1200px`, column, gap 32px                                                                                              | `SiteSection` wide width and `innerClassName="flex flex-col gap-8"`, as `FeaturesSection`                                                                                                                        |
| eyebrow "NOVIDADES NO JOGO", 13px, tracking 0.16em, `#fbbf24`                                                                            | `SectionHeading eyebrow={t.newsEyebrow}` (`Eyebrow`, `text-site-amber`)                                                                                                                                          |
| `h2` "O que chegou ao jogo", 52px / 36px phone, uppercase                                                                                | `SectionHeading title={t.newsTitle}` (`text-4xl min-[760px]:text-[52px]`)                                                                                                                                        |
| grid `repeat(3, minmax(0,1fr))`, gap 16px; phone `1fr`                                                                                   | `grid grid-cols-1 gap-4 min-[760px]:grid-cols-3` (`highlightColumns.ts`)                                                                                                                                         |
| one card: a single column of `minmax(0, 380px)`                                                                                          | `min-[760px]:grid-cols-[minmax(0,380px)]`                                                                                                                                                                        |
| card bg `#1a0a0a`, border `#3a1c1c`, top `3px #fbbf24`                                                                                   | `rounded-lg border border-t-[3px] border-site-edge border-t-site-amber bg-site-surface p-6` (the sign-up card's look)                                                                                            |
| card padding 24px, gap 12px                                                                                                              | `p-6`, `flex flex-col gap-3`                                                                                                                                                                                     |
| `h3` Oswald 22px/1.1, tracking 0.03em, uppercase                                                                                         | the same classes `FeaturesSection` uses for its `h3`                                                                                                                                                             |
| card meta row: chip `v1.1.0` (red `#dc2626`, Oswald 13px/600, tracking 0.06em, radius 4px, padding 2px 8px) and the date, 13px `#a89494` | `flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13px] text-site-muted`; chip `rounded bg-site-red px-2 py-0.5 font-display font-semibold tracking-[0.06em] text-white`; the date from `formatHighlightDate` |
| `p` 15px, line 1.55, `#c4b2b2`                                                                                                           | `m-0 text-[15px] text-site-body [text-wrap:pretty]`                                                                                                                                                              |
| header link "NOVIDADES", Oswald 14px, tracking 0.1em                                                                                     | the header's `NAV_LINK` class (`text-site-lede` with hover), passed as `className`                                                                                                                               |
| no highlight: no heading, no band, no header link                                                                                        | both components return `null`; `FAQ` follows `Recursos principais` directly                                                                                                                                      |

### Intentional deviations from the artboards

1. **No "Jogar agora →" link on a card.** The owner's decision of 2026-11-25 (FR-018a) overrides the
   artboards. The card is a meta row, a title and a sentence; it has no `margin-top: auto` filler.
2. **Version and date are built as drawn** (not a deviation): the owner approved the artboards' card
   with the version chip and the date (2026-11-25), and FR-016 was amended to say so. The date is
   formatted for `pt-BR` in UTC and reads `25 nov 2026`, the artboard's style; the plain `pt-BR`
   format would read `25 de nov. de 2026`, so `formatHighlightDate` builds it by parts and a test
   pins the result. A release whose date cannot be read shows the chip alone.
3. **`ul`/`li` instead of `article`**: a list of cards is a list; not visible.
4. **Two highlights**: the artboards draw three, one and none. Two cards are built as two columns of
   `minmax(0, 380px)`, left-aligned, the one-card rule extended. The owner can see it in the
   quickstart and ask for another layout.
5. **Breakpoint**: the artboards show 1440 and 390 only. The switch from one column to three is the
   site's own `min-[760px]`, where every other section already changes.
6. **Header on the other site pages**: the artboard draws the home only. The item also shows in the
   header of `/privacy`, `/partners` and `/supporters` while highlights exist, as their other
   anchors do (owner confirmed, 2026-11-25).
7. **Fonts**: the artboards use Geist for text; the site's sections use `font-site` (Barlow). The
   area inherits the site's, like every other section.

## Decisions confirmed by the owner (2026-11-25)

No open point remains. The ones raised while planning were settled:

1. **The card keeps the version chip and the date**, as the artboards draw them (FR-016 amended in
   the spec). The site's read model keeps `version` and `deployedAt` per release; the shared reader
   of the highlights and the release step do not change, and the date comes from the body's
   `Deployed` line through a new shared `parseDeployedAt`.
2. **SC-006 and the shared fetch.** Read as: `parseReleaseBody`, the About screen, the page and the
   menu, and every assertion about what the About page shows stay as they are. The fetch and its
   cache are shared by design (FR-014), so the read gains a `highlights` field: four expected values
   in `fetchGithubReleases.test.ts` and the fixtures of `getLatestReleases.test.ts` gain it and
   nothing they assert about releases changes (SC-006 reworded in the spec).
3. **The header item on pages other than the home**: shown on `/privacy`, `/partners` and
   `/supporters` too, with `/#novidades`. The two-highlights layout is as planned.
4. **FR-024's chained test** is two legs joined by one literal Release body: the tools test asserts
   the body the release step writes for a fake deploy, and the website test
   (`homeAfterDeploy.test.tsx`) feeds that same body through the fake fetch, the real fetch, cache
   and reader, and the rendered area. The shared round trip ties the two (research R11; FR-024
   reworded in the spec).

## Complexity Tracking

No Constitution Check violation to justify.

Deliberate costs: `readSpecHighlights` reads each added spec a second time (`git show` per added
spec, a handful per deploy) so that `readPlayerItems` and its tests stay untouched (R3); a second
reader of the `Deployed` line (`parseDeployedAt`, new) so that `parseReleaseBody` stays untouched and
a release with unreadable player items still gets its card's date; the fetch's read gains a
`highlights` array of one entry per usable release (version, date, bullets), mostly empty, so the
window of 5 counts releases that carry none (R5); and the website tests that render the header mock
`readHomeHighlights` the way they already mock `readGameButtonState` (R6).
