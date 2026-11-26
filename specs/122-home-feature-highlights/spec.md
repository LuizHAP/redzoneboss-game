# Feature Specification: The Site Home Shows the Game's Big New Features

**Linear**: RED-122 (https://linear.app/redzonegame/issue/RED-122/site-a-home-mostra-as-novidades-grandes-do-jogo)

**Feature Branch**: `lpansarini/red-122-site-a-home-mostra-as-novidades-grandes`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "RED-122: Site: a home mostra as novidades grandes do jogo. RED-121 records each published version and shows the last 5 in the game's About page. The site's home does not change when something new ships, so visitors never learn about the big features. The home should get an area with the big, important features of the latest versions, fed by the releases, with no change to the home's code for a new one."

## Original Issue

**RED-122: Site: a home mostra as novidades grandes do jogo**

Team RedzoneGame · project Fundação técnica · no milestone · label Feature · no comments.

> ## Contexto
>
> A RED-121 registra cada versão publicada e mostra as últimas 5 no About do jogo. A home do site ([redzoneboss.com](http://redzoneboss.com)) não muda quando sai algo novo, então quem visita o site não fica sabendo das features grandes que entraram.
>
> ## Escopo
>
> - A home do site ganha uma área com as novidades grandes e importantes das últimas versões (só features de destaque, não correções nem ferramentas).
> - Um jeito simples de marcar, na hora de fazer a feature, que ela é de destaque para a home.
> - A área se atualiza sozinha a cada deploy, sem mexer no código da home.
> - Artboards da home com a área nova antes do plan.
>
> ## Pronto quando
>
> - Uma feature marcada como destaque aparece na home depois do deploy que a publicou, com teste.
>
> Depende da RED-121 (as versões e as notas de cada uma).

## Design source

Artboards on the "Redzone Boss Admin" canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz),
first page, to the right of "Maintenance" (canvas version 67). The build follows them:

- "Home · Novidades (RED-122)" (`Home.dc.html`): the home on a desktop, cropped, with the new area
  after "Recursos principais" and before the FAQ.
- "Novidades · estados (RED-122)" (`HomeNewsStates.dc.html`): the area with three highlights, with
  one, and with none (no area and no header link on the page).
- "Home · Novidades, celular (RED-122)" (`HomePhone.dc.html`): the home on a phone.
- The area itself is `HomeNewsSection.dc.html`, imported by the three boards.

The artboards decide the area's place on the page, its look, whether a card is a link, and the
section's heading words. This spec does not fix them. The release tooling's output (the new
`## Home highlights` section of a GitHub Release) has no screen.

What the code does today:

- The home is `packages/website/app/(site)/page.tsx`, which renders
  `packages/website/components/sitePage/sitePage.tsx`: `TopSection`, `PreviewSection`,
  `VisionSection`, `FeaturesSection`, `FaqSection` and `CommunitySection` inside `SiteFrame`. Each
  section is a server component built on `SiteSection` and `SectionHeading`. `FeaturesSection` is a
  list of four fixed cards (`siteCopyPtBr.features`), written by hand; nothing about it follows the
  releases.
- The site has one language. `getSiteCopy()` returns `siteCopyPtBr` and nothing else, the page's
  Open Graph locale is `pt_BR`, and the sign-up form sends `language: 'pt-BR'`. All site copy lives
  in `packages/website/lib/siteCopy/` (`siteCopyPtBr.ts`, typed by `types.ts`). The game's About page
  is in English; the FAQ says the game will launch in Portuguese and English.
- Parts of the home already read per request: the header and the top section render `GameButtonSlot`
  inside `Suspense`, and `readGameButtonState` calls `connection()` because `cacheComponents` allows
  clock reads only in a dynamic render. The rest of the home is a static shell.
- RED-121 shipped the release record (`specs/121-release-versioning/`). `yarn deploy:website` calls
  the release step in `packages/tools/src/release/` after the upload. It tags the published commit
  and creates a GitHub Release whose body (`formatReleaseBody` in
  `packages/shared/src/utils/formatReleaseBody.ts`, contract
  `specs/121-release-versioning/contracts/releaseBody.md`) has three sections: `## Deploy`,
  `## Changes` and `## For players`.
- The `## For players` items come from `readPlayerItems.ts`, which reads each change's added
  `specs/NNN-slug/spec.md` at that commit and takes the title with `parseSpecHeader.ts`. The header
  is the text before the first `## ` heading with HTML comments removed. A line
  `**Player notes**: none` keeps a spec out of the list. Items are English, fixed at release time.
- The game's About page reads the Releases on the server. `fetchGithubReleases.ts` asks GitHub's REST
  API for the latest 30 releases with the read-only `GITHUB_RELEASES_TOKEN` (and
  `GITHUB_RELEASES_REPO` to point elsewhere), and `parseReleaseBody.ts` turns a body into
  `{ deployedAt, items }`. It reads only `## Deploy` and `## For players` and ignores every other
  section, so the Release can grow a section without breaking the About page.
  `getLatestReleases.ts` sorts by version and caches the answer in memory for 5 minutes, or 60
  seconds after a failure. All of it is under `packages/website/game/server/data/releases/`. The
  README's Deployment section tells the owner to put the token in the Vercel project's Production
  environment before RED-121's page ships; whether it is there now is not checked here.
- The two Releases that exist, `v1.1.0` and `v1.1.1`, were written before this issue. Their bodies
  have no highlights section.
- The site already sends `link_clicked` (browser) from `WrapperLink`
  (`components/wrapperLink/wrapperLink.tsx`), with the page, the link address and its text. The
  "Links do site mais clicados" chart in `lib/analytics/dashboards/acquisitionDashboard.ts` counts it
  by `link_url`. The home's `$pageview` is on the "Visitantes e lista de espera" chart of the same
  dashboard. `feature_used` is the game's feature counter (`featureCatalog.ts`) and is not sent by
  the site.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A feature marked as a highlight appears on the home after its deploy (Priority: P1)

The owner writes a feature's spec and puts one line in its header, `**Home highlight**: <headline> —
<one sentence>`. The feature merges and `yarn ship` or `yarn deploy:website` publishes it. The
release step writes the line into the new Release, and a visitor who opens redzoneboss.com a few
minutes later sees the feature in the new area, with no deploy of the site and no edit to the home's
code.

**Why this priority**: this is the whole issue: a way to mark a feature, and the home showing it.

**Independent Test**: run the release step against the fake git and fake GitHub of RED-121 with a
change that adds a spec carrying the line, and check the Release body; render the home with a fake
reader that returns that release, and check the area.

**Acceptance Scenarios**:

1. **Given** a deploy whose change adds `specs/130-x/spec.md` with a `**Home highlight**` line,
   **When** the release step records the Release, **Then** the body has a `## Home highlights`
   section with that headline and sentence, after the existing three sections.
2. **Given** a Release whose body has a highlight, **When** a visitor opens the home after the
   cache time, **Then** the area shows the headline and the sentence.
3. **Given** the release step ran again for a commit whose Release is missing (the finishing
   command), **When** it creates the Release, **Then** the highlight is in it, as it would have been
   the first time.
4. **Given** the site's code was not touched in the meantime, **When** a new highlight is published,
   **Then** it shows up on the home with no new deploy of the site.

---

### User Story 2 - Only highlights show: no fixes, no tooling, no ordinary features (Priority: P1)

Most changes are not worth a home headline. Fixes, chores, tooling and features without the line
stay off the home, though the About page still lists them as before.

**Why this priority**: the issue says "só features de destaque". An area that fills with every
change is the About page again.

**Independent Test**: build the body for a deploy with a fix, a tooling spec, an ordinary feature
spec and a highlighted spec, and check that only the last is in `## Home highlights`.

**Acceptance Scenarios**:

1. **Given** a deploy with a bug fix, a spec carrying `**Player notes**: none` and a feature spec
   with no highlight line, **When** the Release is recorded, **Then** its body has no
   `## Home highlights` section.
2. **Given** a pull request that edits an old spec and adds the highlight line to it, **When** the
   Release is recorded, **Then** nothing is highlighted: only a spec the change adds counts, as for
   the About page's items.
3. **Given** the line is inside an HTML comment (as the template's example is), **When** the release
   step reads the spec, **Then** it does not count.
4. **Given** the highlight line has no headline, no sentence or no separator, or is longer than the
   limits of FR-004, **When** the release step reads it, **Then** the spec is left out of the
   section and the release's output names the spec and the reason; the deploy is not failed.

---

### User Story 3 - The area appears when there is something to show and disappears when there is not (Priority: P1)

A visitor sees the area only while a highlight exists in the recent releases. When none does, when
the Releases cannot be read, or on a day the credential has expired, the home is the page it is
today, with no empty heading and no error.

**Why this priority**: the home is the site's front door. A missing area must look like a choice, not
a failure, and a GitHub outage must not touch the rest of the page.

**Independent Test**: render the home with a fake reader returning highlights, none, and a failed
read, and compare the page to today's.

**Acceptance Scenarios**:

1. **Given** no release has a highlight, **When** a visitor opens the home, **Then** the page has no
   new area and no empty heading.
2. **Given** the reading fails (GitHub is down, the token is missing or expired), **When** a visitor
   opens the home, **Then** the page renders as it does today, with no area and no error message,
   and the rest of the page is not delayed by the read.
3. **Given** the releases `v1.1.0` and `v1.1.1`, which have no highlights section, **When** the home
   reads them, **Then** they add nothing and break nothing; the home shows no area until the first
   highlight is published. Nothing is backfilled.
4. **Given** a release with highlights and one without, **When** the home reads both, **Then** it
   shows the highlights of the first.

---

### User Story 4 - The home shows a few recent highlights, newest first (Priority: P2)

With several highlights in the recent releases, the area shows the newest few and not all of them,
so the home does not grow with every release.

**Why this priority**: it keeps the page short and the news current. It follows from stories 1 to 3,
and the area works without a limit if the owner prefers.

**Independent Test**: render the area with fake releases holding five highlights across three
releases and check which show and in what order.

**Acceptance Scenarios**:

1. **Given** the last 5 releases hold 5 highlights, **When** the home is opened, **Then** it shows
   the 3 from the newest releases, newest release first, and within a release in the order the
   changes were merged.
2. **Given** two highlights have the same headline, **When** the home is opened, **Then** the
   newer one shows once.
3. **Given** a release older than the last 5 holds a highlight, **When** the home is opened, **Then**
   it is not shown.

---

### User Story 5 - The owner marks a highlight in a way that is easy to find (Priority: P2)

Someone writing a spec finds the optional header line in the spec template and the rule in the
documentation, so the line is written when the feature is made and not remembered afterwards.

**Why this priority**: the issue asks for "um jeito simples de marcar, na hora de fazer a feature".
The mechanism works without the template change, but the line would be forgotten.

**Independent Test**: read the template and the docs; run the spec-header tests of the release step
against the template's own example line and check that it is ignored while commented.

**Acceptance Scenarios**:

1. **Given** `.specify/templates/overrides/spec-template.md`, **When** a new spec is made from it,
   **Then** its header carries a commented, optional example of the `**Home highlight**` line, with
   the limits.
2. **Given** `README.md`'s Deployment section and `CLAUDE.md`'s Workflow section, **When** the owner
   reads them, **Then** they say what the line is, where it goes, the language, the limits, and that
   a new highlight needs no change to the home.

---

### Edge Cases

- A spec carries both `**Player notes**: none` and `**Home highlight**`: the two are independent.
  The spec stays out of the About list and its highlight still goes to the home. The owner wrote the
  line on purpose.
- A pull request adds two specs with highlights: two highlights, in commit order.
- A deploy with no change that adds a spec, or no `## Home highlights` section in an older Release
  body: nothing for the home; no empty section is written to the body.
- A Release was edited by hand on GitHub to add a `## Home highlights` section: the home reads it
  like a section the tool wrote. This is how the owner can backfill `v1.1.0` or `v1.1.1` if they
  want; this spec does not.
- A Release whose `## Home highlights` section has a malformed bullet: that bullet is skipped and the
  others show.
- A highlight text with HTML or Markdown (`<script>`, `**x**`): shown as plain text, never as markup.
- A release with highlights and an unreadable `## For players` section: the About page skips it as
  today, and the home still shows its highlights (the two readers are independent).
- The newest release is recorded after the site was built, so the home reads while running and may
  show the previous state until the cache time passes (5 minutes, or 60 seconds after a failed read).
- A Vercel rollback: the home shows the highlights of the Releases, which state what was published,
  not what is live (the RED-121 rule).
- A highlight about a feature the game's release flag still hides (`feature_flags.game` off, or
  the feature behind a later flag): the home shows it anyway. Marking is the author's choice, and
  the owner marks a highlight when the feature is ready to be announced.

## Requirements _(mandatory)_

### Functional Requirements

**Marking a highlight**

- **FR-001**: A spec MUST be able to mark itself as a home highlight with one line in its header,
  before the first `## ` heading: `**Home highlight**: <headline> — <one sentence>`. The headline
  and the sentence are separated by the first `—` (space, em dash, space). The header is read the
  way `parseSpecHeader.ts` reads it, with HTML comments removed, so a commented example does not
  count. A spec without the line is not a highlight, which includes every spec written before this
  issue.
- **FR-002**: Only a spec that the published change **adds** MUST count, found from the commit's
  added files as `readPlayerItems.ts` finds them for the About page. A change that only edits an old
  spec adds no highlight. A spec added twice in one release is one highlight.
- **FR-003**: The line is independent of `**Player notes**: none` (see Edge Cases).
- **FR-004**: The headline MUST be 1 to 40 characters and the sentence 1 to 140, after trimming.
  A line that has no separator, an empty part or a longer part is not a highlight; the release step
  MUST print one line naming the spec and the reason, and MUST NOT fail or stop the release for it.
  The limits are this spec's proposal for fitting a card; the artboards confirm them.
- **FR-005**: The highlight's text is written by the spec's author in **Portuguese**, because the
  home has a single language (`siteCopyPtBr`) and spec titles, which feed the About page, are
  English. The tooling translates nothing (owner, 2026-11-25). If the site gains an English
  version, that needs a second form of the line, in a later issue.

**Writing it into the Release**

- **FR-006**: The release step MUST write the highlights of the deploy into a new `## Home
highlights` section of the GitHub Release body, after `## For players`, as `- <headline> —
<sentence>` bullets in the order of the changes. With no highlight, the section MUST NOT be
  written, so a release with none has the body RED-121 writes today, byte for byte. The three
  existing sections and their order stay as in `contracts/releaseBody.md`.
- **FR-007**: The finishing command (`yarn release --commit <sha> [--url <address>]`) MUST write the
  same section when it creates the missing Release, since it builds the body from the same commits.
  It never edits a Release that already exists, as in RED-121.
- **FR-008**: The reader of the section MUST sit in `@endzone/shared` next to `formatReleaseBody`
  and `parseReleaseBody`, so the writer and the reader are tested against each other (a round-trip
  test), and MUST be separate from `parseReleaseBody`, so the About page's reader and its tests do
  not change. A release is read for its highlights whether or not its `## For players` section is
  readable.
- **FR-009**: The reader MUST return each highlight's headline and sentence as plain text. A
  malformed bullet (no separator, an empty part) is skipped; the others stay. Line endings may be
  `\n` or `\r\n`. Everything outside the section is ignored, so a hand-edited Release keeps
  working.
- **FR-010**: The change MUST NOT add a commit to `main`, a workflow, a database table or a
  `package.json` version, and MUST NOT write to Supabase (constitution V). The release step stays
  a tool that writes tags and Releases only.

**What visitors see**

- **FR-011**: The home MUST get an area for the highlights, in the place and with the look of the
  artboards "Home · Novidades" (desktop), "Home · Novidades, estados da seção" and
  "Home · Novidades, celular". Each highlight shows its headline and its sentence, with the version
  chip and date of its release (FR-016). The area's
  heading and eyebrow words are new keys in `lib/siteCopy/types.ts` and `siteCopyPtBr.ts`, in
  Portuguese, as the artboards give them. It is a new section component under
  `packages/website/components/`, added to `sitePage.tsx` as one line; the other sections are not
  rewritten.
- **FR-012**: The area MUST show highlights only. It MUST NOT show fixes, tooling or the About page's
  items, and it MUST NOT show a release's "Fixes and improvements" line. The version chip and the
  date of each card are those of FR-016.
- **FR-013**: The area MUST show the highlights of the last 5 releases, newest release first and
  within a release in the order the changes were merged, up to 3. A headline that appears twice
  shows once, from the newer release (owner, 2026-11-25: at most 3, from the same 5-release window
  as the About page's list).
- **FR-014**: The area MUST read the highlights from the same Releases and the same reader as the
  game's About page: `fetchGithubReleases.ts` and its 5-minute (60 seconds after a failure) cache in
  `getLatestReleases.ts`, with `GITHUB_RELEASES_TOKEN` and `GITHUB_RELEASES_REPO`. A page view MUST
  NOT call GitHub each time. A new highlight MUST show within that cache time, with no deploy of the
  site. The plan chooses how the reader exposes the highlights (a field of the release summary, or a
  second reader over the same fetch) and where its code lives, as long as the home and the About
  page share one GitHub call and one cache, and a site component does not call GitHub itself.
- **FR-015**: With no highlight in the last 5 releases, or when the read fails or the token is
  missing, the home MUST render as it does today, with no area, no empty heading and no error
  message. The failure MAY go to the server log, as the `[releases]` warning does for the About page.
  The read MUST NOT delay or block the rest of the home: the plan renders the area the way the header
  and the top section render `GameButtonSlot` (a dynamic part inside `Suspense`, `connection()`
  before the clock), so the static shell, the signup form and the FAQ are served as today.
- **FR-016**: The highlights MUST render as plain text. Each card MUST show, as the artboards draw
  it, the version of the release the highlight came from as a chip (`v1.1.0`) and that release's
  deploy date in Portuguese, day, short month and year (`25 nov 2026`), formatted for `pt-BR` in
  UTC so the server's time zone never changes it. The release's commit and address MUST NOT show.
  A release whose date cannot be read shows the chip and no date. (Amended 2026-11-25: the owner
  approved the artboards' card with version and date; this replaces the earlier "version, date and
  commit MUST NOT show".)
- **FR-017**: `v1.1.0` and `v1.1.1`, and any release whose body has no `## Home highlights`
  section, MUST add nothing and cause no error. No existing Release is edited and no tag is made by
  this issue.
- **FR-018**: The site's header navigation (`siteHeader.tsx`) MUST gain a "NOVIDADES" item, as on
  the artboards, that jumps to the area by its `id`. The item MUST appear only when the area shows,
  and disappear with it (owner approved the artboards as drawn, 2026-11-25).
- **FR-018a**: The highlight cards MUST NOT carry a link: no "Jogar agora" or any other link
  inside the area (owner, 2026-11-25, overriding the artboards' card link). The site's existing game
  button stays as it is.

**Documentation and template**

- **FR-019**: `.specify/templates/overrides/spec-template.md` MUST carry an optional, commented
  example of the `**Home highlight**` line next to the `**Player notes**` comment, with the language
  and the limits. `README.md`'s Deployment section and `CLAUDE.md`'s Workflow section MUST say what
  the line is, where it goes, that it is Portuguese, its limits, that the Release gets a
  `## Home highlights` section from it, that the home updates by itself within the cache time, and
  that a new highlight needs no change to the home's code.
- **FR-020**: `specs/121-release-versioning/contracts/releaseBody.md` is RED-121's contract and
  stays as it is. The new section is documented in this spec's plan as a contract of its own
  (`contracts/homeHighlights.md`), which says the section is optional and comes after `## For
players`.

**Measurement**

- **FR-021**: The header's "NOVIDADES" item MUST be built the same way as the header's other
  items, so its click is measured the same way they are (as `link_clicked` if they use
  `WrapperLink`). The area itself has no link and sends no event. See Measurement.

**Tests**

- **FR-022**: The release step MUST have tests, with the fake outside calls of RED-121, for: a
  highlighted added spec becomes a bullet in `## Home highlights`; a deploy with none writes no
  section and the body equals today's; an edited old spec adds none; a commented line adds none; a
  malformed or over-long line is skipped with a printed reason and does not stop the release; a spec
  with both `Player notes: none` and a highlight still highlights; two specs give two bullets in
  order; the finishing command writes the section too.
- **FR-023**: The shared reader MUST have tests, including the round trip with `formatReleaseBody`:
  headline and sentence come back equal; a Markdown or HTML text stays text; a malformed bullet is
  skipped; `\r\n` lines read; a body without the section gives none; a release with unreadable
  `## For players` still gives its highlights.
- **FR-024**: The home MUST have tests, in the site's test project, with the reader replaced by a
  fake (no GitHub call): the area shows highlights from the last 5 releases, newest first, at most 3
  and without a repeated headline; a release older than the 5th is ignored; no area for no
  highlight; no area and no error for a failed read; a release with no highlights section adds
  nothing; each card shows its version chip and its date as in FR-016, with the date format pinned;
  the rest of the home is unchanged. The test that a marked feature appears on the home after its
  deploy has two legs joined by one literal Release body, because the website does not depend on
  the tools workspace and tools may not import the site: in the tools workspace, the release step's
  body for a fake deploy is asserted to hold the exact `## Home highlights` bullet and to be read
  back by the shared reader; in the website, that same literal body, served by a fake GitHub
  answer, goes through the real fetch, cache and reader and is rendered in the area (amended
  2026-11-25, owner).
- **FR-025**: Each of those tests MUST fail when the behaviour it covers is removed (for example,
  with the "only added specs" rule taken out, the edited-spec test must fail), proven one by one
  with the change reverted.

### Key Entities

- **Home highlight**: a feature a spec's author marked for the home: a Portuguese headline and one
  sentence, taken from the spec's header line. One per marked spec the deploy added.
- **Highlights section**: the optional `## Home highlights` part of a Release body, one bullet per
  highlight. Read by the site, ignored by the About page.
- **Release**: RED-121's entity (version, tag, commit, date, address, changes, items), now also
  holding its highlights.
- **Highlights area**: the new section of the home; shows up to 3 highlights from the last 5
  releases and is absent when there are none.

## Measurement _(mandatory)_

- **Events**: no new event. The area is a part of the home, so `$pageview` on `/` (chart
  "Visitantes e lista de espera", `acquisitionDashboard.ts`) already counts who could see it. A
  separate "section viewed" event would repeat the page view, and the game is in a closed beta with
  few visitors, so the owner would read noise. The cards carry no link (FR-018a). The header's
  "NOVIDADES" item is measured like the header's other items (FR-021); when they send
  `link_clicked` with `link_url` and `link_text`, the existing chart "Links do site mais clicados" shows it by address; no catalog
  entry changes, because `link_clicked` is already in `eventCatalog.ts` and on that chart.
  `feature_used` is not used: it counts parts of the game, not the site.
- **Features**: none.
- **Dashboards**: none new. `catalogCoverage.test.ts` stays green because no event is added.
  The release tooling is a maintainer tool with nothing to count (constitution VI: a feature that
  needs no measurement says why).
- **Limit**: with no new event, the owner cannot tell how many visitors saw the area or how many
  highlights were on it. Whether this is enough is a decision for the owner; adding a
  `highlights_viewed` browser event with the number of highlights shown is the first thing to add if
  it is not.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A feature whose spec has the `**Home highlight**` line is on the home after the deploy
  that published it and the cache time (at most 5 minutes), with no deploy of the site and no edit
  to the home's code. The test of FR-024 proves it from a fake deploy to the rendered area.
- **SC-002**: A deploy with no marked feature leaves the Release body, and the home, as they are
  today.
- **SC-003**: In the tests, a bug fix, a tooling spec, an unmarked feature, an edited old spec and a
  commented line each add no highlight to a Release.
- **SC-004**: With the Releases unreadable or no highlight, the home is the page of today, with no
  area, no empty heading and no error, and the read adds no wait to the rest of the page.
- **SC-005**: The home shows at most 3 highlights, none from older than the last 5 releases, and
  none twice.
- **SC-006**: The About page's reader (`parseReleaseBody`), its screen, page and menu, and every
  test assertion about what the About page shows are unchanged and green. The fetch and the cache
  are shared with the home (FR-014), so the read gains a `highlights` field: the expected values
  of the fetch's tests and the fixtures of the cache's tests gain it, and no assertion about the
  About page's releases changes (amended 2026-11-25, owner).
- **SC-007**: Writing a highlight takes one line in a spec header; the template and the docs say so.

## Assumptions

- RED-121 is merged (its commit `d72432ee` is on `main`) and the site's Vercel environment already
  has `GITHUB_RELEASES_TOKEN`. If not, the area is simply absent, as the About page's section is.
- The token reads Contents of the repository, which covers Releases, so no new credential is needed.
- The home is Portuguese only. A future English home is a later issue.
- The artboards "Home · Novidades" are drawn and approved before the plan; this spec does not fix
  the area's place, look, copy or link.
- The first real highlight comes with a later feature. Until then the home looks as it does today.
  To see the area before that, the build is checked with `GITHUB_RELEASES_REPO` pointing at a
  scratch repository whose Release carries a `## Home highlights` section.
- This spec is not a highlight itself and carries no `**Player notes**: none` line: the area it adds
  is something players, and visitors, see.
- The marker is a header line of the spec and not a Linear label or a field of the pull request
  because RED-121 reads everything the release needs from the specs a change adds, and the issue's
  tracker entry is deleted after the merge.
- The About page keeps listing every feature; the home area is a short list of highlights, not a
  replacement.
- Two open questions (how many and how far back, the language) have proposed defaults and do not
  block the plan.
