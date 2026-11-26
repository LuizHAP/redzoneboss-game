# Research: Home Highlights

Each decision names what was read in the code, so the build does not rediscover it. Nothing here
changes a requirement; where the plan reads a requirement, the reading is stated.

## R1. Where the marker lives and what the release step does with it

- **Decision**: the marker is one header line of a spec, `**Home highlight**: <headline> —
<sentence>`. A new pure rule, `parseHomeHighlight(text)` in `packages/tools/src/release/`, reads a
  spec's text and returns `{ kind: 'none' }`, `{ kind: 'highlight', highlight }` or `{ kind:
'invalid', reason }`. It reads the header exactly as `parseSpecHeader` does: the text before the
  first `## ` heading, HTML comments removed, one line at a time, the label matched with the same
  case-insensitive anchored pattern `**Player notes**` uses.
- **Rationale**: FR-001 says "the way `parseSpecHeader.ts` reads it". Two copies of that reading
  would drift, so the lines are produced by one small function, `readHeaderLines(text)`, which
  `parseSpecHeader` now calls; its behaviour and its tests are unchanged (the same text is split,
  stripped of comments and filtered). Checked in `parseSpecHeader.ts`: it takes the lines after the
  title, up to the first line starting `## `, joins them, removes `<!-- ... -->` (multi-line
  allowed) and tests each line; `readHeaderLines` is that, as a function.
- **Rules fixed here, because the spec leaves them to the plan**:
  - The separator is the first `" — "` (space, em dash, space) of the text after the colon. The
    text is padded with one space on each side before searching, so `— sentence` and `headline —`
    are found as an empty headline and an empty sentence rather than as "no separator".
  - Lengths are counted in characters as a reader sees them (`Array.from(text).length`), after
    trimming, so an accented letter or an emoji is one.
  - If a header has more than one `**Home highlight**` line, the first one counts and the others
    are ignored. The spec says "one line"; the first-wins rule is deterministic and cheap, and the
    template's example is a single line.
  - The line is independent of `**Player notes**: none` (FR-003) and of the spec's title: a spec
    with no `# Feature Specification:` first line can still be a highlight.
- **Alternatives considered**:
  - A Linear label or a pull request field: the issue is deleted after the merge and RED-121 reads
    everything from the specs a change adds (spec Assumptions). Rejected by the spec.
  - Reading the line anywhere in the file: the template's commented example and a spec that
    quotes the line in its body (this spec does) would count. Rejected; the header only.
  - Extending `parseSpecHeader` to return the highlight: it would change the return value its
    tests compare with `toEqual`. Rejected; a sibling file leaves it and its tests alone.

## R2. The reader of the added specs, and why it is a sibling of `readPlayerItems`

- **Decision**: `readSpecHighlights(deps, changes)` in `packages/tools/src/release/` walks the
  changes in order and each change's `addedSpecs` (the paths `readChanges` took from
  `git diff-tree --diff-filter=A`), reads each path once as of that commit with
  `deps.git.readFileAt`, runs `parseHomeHighlight`, and returns `{ highlights, skipped }`:
  the valid highlights in commit order, and one `{ path, reason }` for each refused line. A path
  added by two changes counts once.
- **Rationale**: FR-002 asks for the About page's rule, "only a spec the change adds"; reusing
  `change.addedSpecs` gives exactly that, so an edited old spec adds no highlight and the test for
  it is the one the About page already has in spirit. `readPlayerItems` returns
  `{ titles, fixes }` and its tests assert it with `toEqual`; adding a field would change five
  assertions of a tested module for no gain. The cost is a second `git show` per added spec, a
  handful per deploy.
- **The finishing command (FR-007)** needs no code of its own: `buildReleaseRecord` already
  rebuilds the changes of an existing tag, and `recordRelease` calls `readSpecHighlights` on
  `record.changes` for both a new and an existing plan. A test covers it (tag on GitHub, Release
  missing).
- **Printed reasons (FR-004)**: `recordRelease` logs one line per skipped spec through `deps.log`,
  `Release: Home highlight skipped in specs/130-x/spec.md: <reason>`, before it publishes. It never
  stops the release. The fake world's `log` was a no-op; it now records the lines (`lines()`), so
  the test reads what the owner would read.
- **Alternatives considered**:
  - Failing the release on a bad line: the site is already published; a typo in a marketing line
    must not leave the deploy unrecorded. Rejected by FR-004.
  - Validating in a pre-commit hook or a spec check: a second place to maintain and no way to
    cover the squash commit that actually ships. Not asked for; the printed reason is the feedback.

## R3. The body: one optional input on `formatReleaseBody`

- **Decision**: `ReleaseBodyInput` gets `homeHighlights?: HomeHighlight[]` (optional). When it
  holds at least one item, the writer appends `## Home highlights`, a blank line and one bullet
  `- <headline> — <sentence>` per item, after `## For players`; otherwise it appends nothing and
  the string is the one RED-121 writes today, byte for byte.
- **Rationale**: FR-006. Optional keeps `fetchGithubReleases.test.ts` and every other existing
  caller compiling and passing unchanged, and "no highlight, no section" falls out of the type
  rather than of a flag. The writer's current return is `[...deploy, '', ...changes, '',
...players, ''].join('\n')`; with highlights it is `[..., ...players, '', ...highlights, '']`, so
  the three existing sections and their order are untouched and a test compares the no-highlight
  body with the one the old signature produces.
- **Why `" — "` in the bullet**: the headline cannot contain the separator (the parser split at the
  first one), so splitting the bullet at its first `" — "` always returns the original pair. A
  sentence may contain `" — "`; it is everything after the first.
- **Alternatives considered**:
  - A JSON block in an HTML comment: invisible to the owner on GitHub, who must be able to see and
    fix what visitors will read. Rejected for the same reason as in RED-121 (its R4).
  - A second Release asset: a second authenticated call per release. Rejected.
  - Two bullets or a nested list per highlight: harder to hand-edit. Rejected.

## R4. The reader: separate from `parseReleaseBody`, in shared

- **Decision**: `parseHomeHighlights(body): HomeHighlight[]` in
  `packages/shared/src/utils/parseHomeHighlights.ts`. It splits the body on `\r?\n`, finds the line
  `## Home highlights` (trimmed), and takes the `- ` bullets up to the next `## ` heading or the
  end. Each bullet is trimmed and split at its first `" — "`; a bullet with no separator or an empty
  part is skipped. It returns `[]` when the section is missing. Text is returned as text, never as
  markup.
- **Rationale**: FR-008 and FR-009. `parseReleaseBody` returns `undefined` for a body with no
  readable `## For players`, which would drop a release whose highlights are fine; a separate
  reader never has that dependency. `parseReleaseBody` reads items "up to the next `## ` heading",
  so the new section after `## For players` does not leak into the About page's items; a test in
  the new reader's file asserts `parseReleaseBody` returns the same items for a body with and
  without the section (the one place a shared change could reach the About page).
- **Alternatives considered**:
  - Adding `highlights` to `parseReleaseBody`'s result: changes a function and tests SC-006 wants
    left alone, and inherits its "unreadable" case. Rejected.
  - Reading the section in the site: the writer and the reader would live in different packages
    with no round trip. Rejected by FR-008.

## R5. One fetch and one cache for both readers

- **Decision**: in `packages/website/game/server/data/releases/`:
  - `fetchGithubReleases` still asks GitHub once (`per_page=30`, the token, the 3 second limit,
    `[releases]` warnings) and now returns `{ releases, highlights, failed }`. For each non-draft
    release whose tag matches `v<int>.<int>.<int>` it adds `{ version, highlights }` to
    `highlights` (the list may be empty; a `null` body gives an empty list). `releases` is built
    exactly as before.
  - `getLatestReleases.ts` keeps one `cached` value holding both lists and the expiry (5 minutes,
    60 seconds after a failure). `getLatestReleases()` returns its `releases`; the new
    `getLatestHighlights()` returns its `highlights`, sorted newest version first. Both go through
    one internal function, so a call to either, inside the cache time, makes no request, and the
    About page and the home share the one cache.
- **Rationale**: FR-014 asks for "one GitHub call and one cache" and "a site component does not call
  GitHub itself". A second reader over a second fetch would double the calls and the failure
  windows. The window of 5 releases (R9) needs the releases that carry no highlight, hence one
  entry per usable release.
- **What changes in existing tests**: four expected reads in `fetchGithubReleases.test.ts` gain
  the `highlights` they now include, and `getLatestReleases.test.ts`'s `good()` helper and its
  failed-read literal gain `highlights: []` (the mock's return type). No assertion about what the
  About page shows changes. This is the reading of SC-006, confirmed by the owner (2026-11-25) and written into the spec.
- **Alternatives considered**:
  - Leaving `fetchGithubReleases` untouched and adding a new fetch for the home: two GitHub calls
    per window and two caches, against FR-014. Rejected.
  - A raw-list cache with two mappers on top: moves the cache out of `getLatestReleases.ts` and
    makes its tests (which mock `./fetchGithubReleases`) mock a new module. Larger change to the
    About page's path for the same result. Rejected.
  - Adding `highlights` to `ReleaseSummary`: a release with unreadable `## For players` is dropped
    before it gets a summary (FR-008 forbids that), and the About page would carry a field it never
    reads. Rejected.

## R6. The home keeps its static shell: the same pattern as the game button

- **Decision**: `readHomeHighlights()` in `components/highlightsSection/` is

  ```ts
  export const readHomeHighlights = cache(async (): Promise<HomeHighlight[]> => {
    await connection();
    ...select(await getLatestHighlights())
  });
  ```

  with a `try/catch` that returns `[]` and logs a `[releases]` warning, so nothing can throw into
  the header of every site page. Both consumers render inside `<Suspense>` (fallback `null`).

- **Rationale**: read in `readGameButtonState.ts`: `await connection()` first because
  `cacheComponents` allows clock reads (here, `getLatestHighlights`' `Date.now()`) only after
  request data; `cache()` from React so the header and the top section agree within a request.
  `siteHeader.tsx` and `topSection.tsx` put the dynamic part inside `Suspense`, and `page.test.tsx`
  proves the home serves its content while that read never resolves. The new area follows suit,
  and the page test gains the same proof for `readHomeHighlights` (SC-004: "the read adds no wait
  to the rest of the page"). The `try/catch` is not for GitHub, whose reader never throws, but for
  an unforeseen error that would otherwise break the privacy, partners and supporters pages too.
- **Streaming**: the area is in the response's HTML stream (a server component), so it is indexable
  and needs no JavaScript; a visitor sees it a moment after the static shell, as the game button.
- **Alternatives considered**:
  - Reading in the page and passing props: makes the whole home dynamic and removes the static
    shell. Rejected by FR-015.
  - `use cache` with a revalidation time: a second cache over the one the About page uses (FR-014)
    and a new Next feature to learn here for no gain. Rejected.
  - A route handler the browser calls: a client fetch, a flash of nothing, no SEO. Rejected.

## R7. How the header learns whether highlights exist

- **Decision**: it does not "learn": it reads. `HighlightsNavLink` (async server component) awaits the
  same `readHomeHighlights()` as the area and renders `null` for none. Details in plan, "How the
  header learns about the highlights".
- **Rationale**: the header is already a server component with a `Suspense` hole for the game
  button; a second hole costs nothing and needs no new mechanism. One cached reader means the two
  renderings cannot disagree within a request (the 5 minute cache can change between requests, for
  both at once).
- **Alternatives considered**:
  - A client header reading a context or fetching: needs a provider, a client boundary and a
    second read, and flashes. Rejected.
  - `SiteFrame` or the page reading and passing a prop to the header: makes the static shell
    dynamic for every site page and threads a prop through two components. Rejected.
  - Always showing the item and hiding it by CSS: the item would exist in the HTML and in the
    accessibility tree. Rejected by FR-018.
  - Showing the item on the home only: needs a flag through `SiteFrame`. Not asked; its
    neighbours show on every site page. Confirmed by the owner (2026-11-25).
- **Measurement (FR-021)**: the header's three anchors are plain `<a href>` elements (none uses
  `WrapperLink`), so "built the same way" means a plain `<a>`, and it sends no event, as they do.
  The spec's Measurement section anticipates it ("when they send `link_clicked`..."): they do not,
  so there is nothing to add and `catalogCoverage.test.ts` is unaffected.

## R8. The area's look: tokens, not hex

- **Decision**: the section is `SiteSection` + `SectionHeading` + a grid of `HighlightCard`s, with
  the classes in plan's mapping table. Every colour is a `site-*` token (the artboard's `#140707`
  is `site-band`, `#3a1c1c` is `site-edge`, `#c4b2b2` is `site-body`); no hex is written.
- **Rationale**: the build follows the artboards, and the repository's convention is the tokens in
  `tailwind.config.ts`. The sign-up card in `topSection.tsx` already draws the same
  `border-t-[3px] ... border-t-site-amber` card, and `FeaturesSection` the same `h3` and `p`.
- **Copy**: three new keys in `types.ts` and `siteCopyPtBr.ts`, in Portuguese, as drawn:
  `navNews: 'NOVIDADES'`, `newsEyebrow: 'NOVIDADES NO JOGO'`, `newsTitle: 'O que chegou ao jogo'`.
  The site has one language, so nothing else is added.
- **Grid by count**: Tailwind needs literal class names, so `highlightColumns.ts` maps 1, 2 and 3 to
  full class strings. Phone: one column.
- **Card contents**: the headline in an `h3` and the sentence in a `p`, both plain text (React
  escapes them; a `<script>` or `**x**` in a headline shows as typed). Above the title, as the artboard
  draws it, a meta row: the version chip (`v` plus the release's version) and the date
  (`formatHighlightDate`, `25 nov 2026`). No link, no commit, no icon (FR-016 as amended, FR-018a).
- **Alternatives considered**: a bespoke section with inline styles copied from the artboard
  (rejected: the site has no inline-style sections but the top background); building the card as
  an `article` with a link slot (rejected: FR-018a).

## R9. Which releases count, and the order

- **Decision**: `selectHomeHighlights(releases)` takes the releases newest version first (the order
  `getLatestHighlights` returns), keeps the first 5, flattens their highlights in release order
  and, inside a release, in bullet order (the order of the changes), drops a highlight whose
  trimmed headline was already taken from a newer release, and returns the first 3. Constants:
  `HOME_RELEASE_WINDOW = 5`, `HOME_HIGHLIGHT_LIMIT = 3`.
- **Reading of "the last 5 releases"** (FR-013, "the same 5-release window as the About page's
  list"): the 5 newest non-draft releases with a `v<int>.<int>.<int>` tag, whether or not they have
  highlights and whether or not their `## For players` is readable. A release with none counts toward
  the 5 (spec: "a release older than the 5th is ignored"). For every Release the tool writes this is
  the About page's window too; they differ only for a hand-written release with no player items,
  which the About page skips and the home counts, and that follows from FR-008 (read for its
  highlights whether or not `## For players` is readable).
- **Dedupe**: exact match of the trimmed headline, applied before the limit, so three distinct
  highlights show when a repeated one sits among them. A different case or spelling is a different
  headline; the owner controls the text.
- **Alternatives considered**: the last 5 releases that have highlights (rejected: it would show
  features of months ago; the spec says a release older than the 5th is ignored), and a limit applied
  before the dedupe (rejected: a repeat would leave a short list).

## R10. Documentation and the template (FR-019)

- **Decision**:
  - `.specify/templates/overrides/spec-template.md`: a second commented header example right
    after the existing `**Player notes**` comment, with the line, the language (Portuguese), the
    limits (headline 1 to 40 characters, sentence 1 to 140) and "put it only on a feature worth a
    home headline". It is inside `<!-- ... -->`, so `parseHomeHighlight` ignores it; a test reads the
    template and asserts exactly that, as `parseSpecHeader`'s test does for the opt-out.
  - `README.md`, the Releases section (line 212 on): a bullet "Home highlights" with what the
    line is, where it goes, Portuguese, the limits, the `## Home highlights` section, the cache
    time and "no change to the home's code"; the sentence about the token now also says the home
    area disappears without it.
  - `CLAUDE.md`, the Workflow bullet that mentions `**Player notes**: none`: a sentence for the
    highlight line.
  - `.env.example`: the comment above `GITHUB_RELEASES_TOKEN` also names the home's area.
- **Rationale**: SC-007: writing a highlight is one line, and the template and the docs say so. The
  quoted example in `specs/122-home-feature-highlights/spec.md` is in the body, after a `## `
  heading, so it never counts for this spec (also checked by the rule's test of "after a heading").

## R11. The test that a marked feature reaches the home (FR-024)

- **Decision**: two legs joined by one Release body, because one test cannot import both halves.
  - Leg 1, in `@endzone/tools` (`recordReleaseHighlights.test.ts`): `recordRelease` over the fake
    world with a change that adds `specs/130-x/spec.md` carrying the line; assert the exact bullet
    in `## Home highlights` and that `parseHomeHighlights(body)` returns the pair.
  - Leg 2, in `@endzone/website` (`homeAfterDeploy.test.tsx`): the same literal body is the body of
    a fake GitHub answer (`vi.stubGlobal('fetch', ...)`, token in the environment); the real
    `fetchGithubReleases`, `getLatestHighlights`, `readHomeHighlights` (with `next/server`'s
    `connection` mocked) and `HighlightsSection` render it; assert the headline and the sentence
    are on the page and the header item is there.
  - The shared round trip (`parseHomeHighlights` of `formatReleaseBody`) ties the two legs.
- **Why not one test**: `packages/website` does not depend on `@endzone/tools`, `.dependency-cruiser.cjs`
  forbids tools importing the site, and a relative import across workspaces would bypass both.
  Adding `@endzone/tools` as a website dependency to make one test possible changes two
  `package.json` files and the lockfile for a test convenience. Confirmed by the owner (2026-11-25) and written into FR-024.
- **Alternatives considered**: a relative import of `recordRelease` and `fakeReleaseDeps` in the
  website test (rejected: breaks the workspace boundary and the website's `tsc` would compile the
  tools' sources under another config); an end-to-end test with a scratch repository (kept as the
  manual quickstart scenario, since it needs the network and a token).

## R12. Revert checks and what already exists

- **Decision**: every behaviour test has a row in quickstart's revert check table (remove the
  behaviour, see the named test fail, restore). Tests that pass the moment they are written because
  an earlier task built the behaviour (the US2 filters pass once `readSpecHighlights` exists) are
  marked as such in `tasks.md`, and the revert check is what proves them (FR-025).
- **Facts read in the code, so the tasks do not rediscover them**:
  - `packages/tools/src/release/testing/fakeReleaseDeps.ts` takes `history` entries with `adds`
    (path to file text); `readFileAt` returns the latest text added at or before the commit;
    `addedFiles` lists the keys of `adds`. `log` is a no-op today.
  - `readChanges` gives each `Change` its `addedSpecs` (paths matching `specs/<x>/spec.md`).
  - `publishRecord(deps, record, items, address)` builds the body in `bodyOf`; `recordRelease`
    calls `readPlayerItems` then `publishRecord`.
  - The shared package is compiled by Next from source with SWC; `transpilePackages.test.ts` fails
    on syntax SWC rejects, so it runs after the shared tasks.
  - `app/(site)/page.test.tsx`, `siteFrame.test.tsx` and `sitePage.test.tsx` mock
    `readGameButtonState`; once the header and the home use `readHomeHighlights` they need the same
    kind of mock, or the real `connection()` runs outside a request.
  - `vitest.config.ts` projects: `site` (node, `components`, `lib`, `app` outside `app/play`),
    `game` (jsdom), `server` (`game/server/**/*.test.ts`, with the PGlite setup file).
  - Existing releases `v1.1.0` and `v1.1.1` have no highlights section and stay as they are
    (FR-017).

### Check results (implementation, 2026-11-25)

- **R12, existing Releases**: `gh release view v1.1.0` and `v1.1.1` were read; neither body holds a
  `## Home highlights` section (only Deploy, Changes and For players).
- **R8, artboards**: `HomeNewsSection.dc.html` still matches the mapping table in the plan (card
  look, chip, date, `h3`, `p`); the only differences are the ones the plan lists (no card link,
  `li` for `article`, the site's breakpoint and fonts).
